"""
Local, hardware-free smoke tests for OnionDeck's Python backend.

Run from the plugin root:
    python3 tests/test_manager.py

It injects a tiny `decky` stub and uses a fake OnionHopV3.Cli REPL that
reproduces the real CLI's output format. It also starts a fake Tor control
server to verify cookie auth + GETINFO parsing + NEWNYM, and checks SOCKS5
greeting/CONNECT framing. None of this requires a Steam Deck or Tor.
"""
import asyncio
import hashlib
import json
import os
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
sys.modules["decky"] = __import__("stub_decky")
sys.path.insert(0, ROOT)
import main  # noqa: E402

FAKE_CLI = os.path.join(HERE, "fake_cli.py")


async def test_manager():
    mgr = main.OnionHopManager()
    await mgr.start_cli(FAKE_CLI)
    assert mgr.is_running()
    v = await mgr.version()
    assert v and "OnionHop CLI" in v, v
    res = await mgr.connect(dict(main.DEFAULT_SETTINGS))
    assert mgr.cli_connected and mgr.socks_port == 9050, res
    assert any("Connected via" in l for l in res["output"]), res
    assert (await mgr.new_identity())["ok"]
    assert (await mgr.set_exit_country("de"))["ok"]
    assert (await mgr.snowflake_start(5))["ok"]
    assert (await mgr.scan_bridges("obfs4", 50))["ok"]
    assert (await mgr.ensure_deps())["ok"]
    await mgr.disconnect()
    assert not mgr.cli_connected
    await mgr.stop_cli()
    assert not mgr.is_running()
    print("✓ manager + fake CLI REPL")


async def test_tor_control():
    async def fake_tor(reader, writer):
        await reader.readline()  # AUTHENTICATE <cookie>
        writer.write(b"250 OK\r\n")
        await writer.drain()
        replies = {
            "GETINFO version": b"250-version=Tor 0.4.8.13\r\n250 OK\r\n",
            "GETINFO status/bootstrap-phase":
                b'250-status/bootstrap-phase=NOTICE BOOTSTRAP PROGRESS=100 TAG=done SUMMARY="Done"\r\n250 OK\r\n',
            "GETINFO traffic/read": b"250-traffic/read=12345\r\n250 OK\r\n",
            "GETINFO traffic/written": b"250-traffic/written=6789\r\n250 OK\r\n",
            "GETINFO net/listeners/socks": b'250-net/listeners/socks="127.0.0.1:9050"\r\n250 OK\r\n',
            "SIGNAL NEWNYM": b"250 OK\r\n",
        }
        while True:
            raw = await reader.readline()
            if not raw:
                break
            cmd = raw.decode(errors="replace").strip()
            if cmd == "QUIT":
                writer.write(b"250 closing\r\n")
                await writer.drain()
                break
            writer.write(replies.get(cmd, b"510 Unrecognized\r\n"))
            await writer.drain()
        writer.close()

    server = await asyncio.start_server(fake_tor, "127.0.0.1", 0)
    port = server.sockets[0].getsockname()[1]
    td = tempfile.mkdtemp()
    with open(os.path.join(td, "control_port.txt"), "w") as f:
        f.write("PORT=127.0.0.1:%d" % port)
    with open(os.path.join(td, "control_auth_cookie"), "wb") as f:
        f.write(b"\x01\x02\x03\x04")

    mgr = main.OnionHopManager()
    mgr.tor_data_dir = lambda: td  # type: ignore[method-assign]
    info = await mgr.tor_info()
    assert info["tor_control_available"] and info["tor_bootstrap"] == 100, info
    assert info["bytes_read"] == 12345 and info["bytes_written"] == 6789, info
    assert info["tor_version"] == "Tor 0.4.8.13", info
    assert (await mgr.tor_control(["SIGNAL NEWNYM"])) == ["250 OK"]
    server.close()
    await server.wait_closed()
    print("✓ Tor control (cookie auth, GETINFO, NEWNYM)")


async def test_socks5_framing():
    async def fake_socks(reader, writer):
        greeting = await reader.readexactly(3)
        assert greeting == b"\x05\x01\x00", greeting
        writer.write(b"\x05\x00")
        await writer.drain()
        try:
            head = await asyncio.wait_for(reader.readexactly(5), 0.5)  # CONNECT request
        except (asyncio.TimeoutError, asyncio.IncompleteReadError):
            writer.close()  # greeting-only probe (socks5_check)
            return
        assert head[0] == 5 and head[1] == 1 and head[2] == 0 and head[3] == 3
        n = head[4]
        host = await reader.readexactly(n + 2)
        assert host.endswith(b"\x01\xbb")  # port 443
        writer.write(b"\x05\x00\x00\x01\x7f\x00\x00\x01\x00\x50")
        await writer.drain()
        writer.close()

    server = await asyncio.start_server(fake_socks, "127.0.0.1", 0)
    port = server.sockets[0].getsockname()[1]
    mgr = main.OnionHopManager()
    assert await mgr.socks5_check(port)
    assert await mgr.socks5_connect_check(port)
    server.close()
    await server.wait_closed()
    print("✓ SOCKS5 greeting + CONNECT framing")


def test_build_connect_args():
    a = main.build_connect_args({})
    assert a[:6] == ["connect", "--smart", "on", "--mode", "proxy", "--proxy-scope"], a
    b = main.build_connect_args({
        "mode": "tun", "bridges": True, "bridge_type": "snowflake", "exit_country": "DE",
        "engine": "classic", "lan": True, "lan_interface": "wlan0", "sni": "a.com,b.com",
    })
    for flag in ("--mode tun", "--tun-stack gvisor", "--bridges on", "--bridge-type snowflake",
                 "--exit de", "--engine classic", "--lan on", "--lan-interface wlan0", "--sni a.com,b.com"):
        assert flag in " ".join(b), (flag, b)
    # plugin-level lists map onto OnionHop's "Custom list" source and force bridges on
    for src in ("vpn-russia", "custom"):
        c = main.build_connect_args({"bridge_source": src, "bridges": False})
        assert "--bridges on" in " ".join(c), c
        assert "--bridge-source custom" in " ".join(c), c

    lines = main.parse_bridge_lines(
        "# comment\n\nabfs4 garbage line\n"
        "obfs4 185.177.207.152:8443 A9C8833F3819D9D08B863225DE198D8D486C67AA cert=AAA iat-mode=0\n"
        "109.105.109.163:29001 4C331FA9B3D1D6D8FB0D8FBBF0C259C360D97E6A\n"
        "obfs4 185.177.207.152:8443 A9C8833F3819D9D08B863225DE198D8D486C67AA cert=AAA iat-mode=0\n"
    )
    assert len(lines) == 2 and lines[0].startswith("obfs4"), lines
    assert main.mirror_urls("https://x/y")[0] == "https://x/y"
    assert len(main.mirror_urls("https://x/y")) == len(main.DOWNLOAD_MIRRORS)
    print("✓ connect flags, bridge parsing and mirrors")


async def test_install_fallback_and_progress():
    import io
    import tarfile

    payload = b"#!/bin/sh\necho fake\n"
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as tf:
        info = tarfile.TarInfo("OnionHopV3.Cli")
        info.size = len(payload)
        info.mode = 0o755
        tf.addfile(info, io.BytesIO(payload))
    blob = buf.getvalue()
    checksum = hashlib.sha256(blob).hexdigest().encode()

    calls = []

    async def fake_fetch(urls, timeout=30.0, label="download", progress=None, expected_size=None):
        url = urls[0]
        calls.append(url)
        if url.endswith(".sha256.txt"):
            return checksum, url
        if progress:
            progress(len(blob) // 2, len(blob))
            progress(len(blob), len(blob))
        return blob, url

    original_fetch = main.fetch_bytes_async
    original_resolve = main._resolve_latest_release_async
    main.fetch_bytes_async = fake_fetch

    async def no_metadata():
        raise RuntimeError("GitHub blocked")

    main._resolve_latest_release_async = no_metadata
    phases = []

    def report(phase, received=0, total=None, message=""):
        phases.append((phase, received, total))

    try:
        result = await main._install_onionhop_async(tempfile.mkdtemp(), progress=report)
    finally:
        main.fetch_bytes_async = original_fetch
        main._resolve_latest_release_async = original_resolve

    assert result["ok"] and result["cli_path"], result
    assert result.get("fallback_tag") == main.ONIONHOP_FALLBACK_TAG, result
    assert "verify" in [p[0] for p in phases], phases
    assert phases.count(("download", len(blob), len(blob))) == 1, phases
    assert "extract" in [p[0] for p in phases] and "done" in [p[0] for p in phases], phases
    print("✓ async fallback release + install progress phases")


async def test_update_cache_on_rate_limit():
    decky = sys.modules["decky"]
    old_settings = decky.DECKY_PLUGIN_SETTINGS_DIR
    td = tempfile.mkdtemp()
    decky.DECKY_PLUGIN_SETTINGS_DIR = td
    release = {
        "tag": "v9.9.9",
        "asset_url": "https://github.com/x/y/releases/download/v9.9.9/OnionDeck.zip",
        "asset_size": 123,
    }
    with open(os.path.join(td, "update_check_cache.json"), "w", encoding="utf-8") as f:
        json.dump({"checked_at": time.time() - 60, "release": release}, f)

    original = main._latest_plugin_release_async

    async def blocked():
        raise RuntimeError("HTTP 403 rate limit exceeded")

    main._latest_plugin_release_async = blocked
    try:
        result = await main.Plugin().get_update_info()
    finally:
        main._latest_plugin_release_async = original
        decky.DECKY_PLUGIN_SETTINGS_DIR = old_settings
    assert result["ok"] and result["from_cache"], result
    assert result["latest_version"] == "9.9.9" and result["asset_size"] == 123, result
    print("✓ update check cache used on GitHub rate limit")


def test_version_and_update_zip():
    assert main._version_key("v1.2.0") == (1, 2, 0)
    assert main._version_key("1.10.1-beta") == (1, 10, 1)
    assert main._version_key("garbage") == (0, 0, 0)

    import io
    import zipfile

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        zf.writestr("OnionDeck/plugin.json", json.dumps({"name": "OnionDeck", "api_version": 1}))
        zf.writestr("OnionDeck/main.py", "class Plugin: pass\n")
        zf.writestr("OnionDeck/package.json", json.dumps({"version": "1.2.0"}))
        zf.writestr("OnionDeck/dist/index.js", "// bundle\n")
    top, manifest = main._validate_plugin_zip(buf.getvalue(), "1.2.0")
    assert top == "OnionDeck" and manifest["name"] == "OnionDeck"

    bad = io.BytesIO()
    with zipfile.ZipFile(bad, "w") as zf:
        zf.writestr("other/main.py", "x")
    try:
        main._validate_plugin_zip(bad.getvalue())
        raise AssertionError("foreign plugin zip accepted")
    except RuntimeError:
        pass
    try:
        main._validate_plugin_zip(b"<html>not a zip</html>" * 20)
        raise AssertionError("HTML body accepted as update ZIP")
    except RuntimeError as e:
        assert "PK" in str(e), e
    print("✓ version parsing + update ZIP validation (incl. PK magic)")


async def test_safe_backend_errors():
    # Other tests may have dropped a managed CLI into the shared stub runtime
    # dir; remove it so this test deterministically exercises the not-found path.
    import shutil
    managed = os.path.join(main.Plugin().manager.runtime_dir(), "onionhop-cli")
    if os.path.isdir(managed):
        shutil.rmtree(managed, ignore_errors=True)

    p = main.Plugin()
    p._settings = dict(main.DEFAULT_SETTINGS)
    result = await p.connect()
    assert result.get("ok") is False and result.get("code") == "cli_not_found", result
    assert p._last_error and p._last_error["code"] == "cli_not_found", p._last_error
    # Read-only methods must still work after a failure.
    settings = await p.get_settings()
    assert settings["mode"] == "proxy", settings
    assert isinstance(await p.get_logs(5), list)
    print("✓ structured backend errors (no raw Python exceptions)")


async def test_bridge_lists_and_sudo():
    p = main.Plugin()
    p._settings = dict(main.DEFAULT_SETTINGS)
    r = await p.set_custom_bridges(
        "# comment\nobfs4 185.177.207.152:8443 A9C8833F3819D9D08B863225DE198D8D486C67AA cert=AAA iat-mode=0\n"
        "not a bridge\n"
    )
    assert r["ok"] and r["count"] == 1, r
    src = await p.set_bridge_source("custom")
    assert src["source"] == "custom", src
    with open(p._onionhop_settings_file(), encoding="utf-8") as f:
        oh = json.load(f)
    assert oh["BridgeSourceMode"] == "Custom list", oh
    assert "obfs4 185.177.207.152" in oh["CustomBridges"], oh
    assert "--bridge-source custom" in " ".join(main.build_connect_args(p._settings))
    st = await p.get_sudo_status()
    assert isinstance(st.get("ready"), bool), st
    print("✓ bridge lists + sudo status")


async def main_async():
    test_build_connect_args()
    await test_install_fallback_and_progress()
    await test_update_cache_on_rate_limit()
    test_version_and_update_zip()
    await test_manager()
    await test_tor_control()
    await test_socks5_framing()
    await test_safe_backend_errors()
    await test_bridge_lists_and_sudo()
    print("\nALL TESTS PASSED")


if __name__ == "__main__":
    asyncio.run(main_async())
