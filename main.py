"""
OnionDeck — Decky Loader plugin to control OnionHop (Tor routing) on Steam Deck.

The plugin runs OnionHop's headless command-line interface
(``OnionHopV3.Cli``) as a long-lived child process, keeps it in interactive
mode, and drives it by sending commands on stdin (connect / disconnect /
newnym / ...).  Independently of scraping the CLI's human-readable output it
*probes* the truth:

* is the SOCKS port accepting connections?
* does a SOCKS5 greeting succeed?
* what does Tor's control port report (bootstrap, listeners, traffic)?

Everything the frontend needs is exposed as async methods on ``Plugin`` plus a
periodic ``oniondeck_status`` event.  No state is hidden from the user.

OnionHop is a separate GPL-3.0 program by its own authors; this plugin only
launches and talks to it.  See README.
"""

from __future__ import annotations

import aiohttp
import asyncio
import base64
import collections
import functools
import hashlib
import io
import json
import os
import platform
import re
import shlex
import shutil
import signal
import subprocess
import sys
import tarfile
import tempfile
import time
import traceback
import zipfile
from typing import Any, Callable, Dict, List, Optional, Tuple

import decky  # provided by Decky Loader

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

PLUGIN_NAME = "OnionDeck"

# OnionHop V3 headless CLI binary names we look for (Linux). The CLI ships in
# the "OnionHopCLI-<version>-linux-x64.tar.gz" release package as OnionHopV3.Cli.
CLI_BINARY_NAMES = (
    "OnionHopV3.Cli",
    "OnionHopV3.Cli.exe",
    "onionhop-v3-cli",
    "onionhop-cli",
    "OnionHopCLI",
)

# Common install locations on SteamOS / Steam Deck.
CLI_SEARCH_DIRS = (
    "/opt/onionhop",
    "/opt/onionhop-cli",
    "/opt/OnionHopCLI",
    "~/Applications",
    "~/.local/bin",
    "/usr/local/bin",
    "/usr/bin",
    "~/.local/share/OnionHopCLI",
)

ONIONHOP_GITHUB_LATEST = "https://api.github.com/repos/center2055/OnionHop/releases/latest"
ONIONHOP_RELEASES_LATEST = "https://github.com/center2055/OnionHop/releases/latest"
# Used only when GitHub metadata is unreachable (API/pages blocked on the network).
ONIONHOP_FALLBACK_TAG = "v3.12"

# OnionDeck's own releases (self-update).
PLUGIN_GITHUB_REPO = "modernbarbarian/OnionDeck"
UPDATE_API_LATEST = f"https://api.github.com/repos/{PLUGIN_GITHUB_REPO}/releases/latest"
UPDATE_RELEASES_LATEST = f"https://github.com/{PLUGIN_GITHUB_REPO}/releases/latest"
UPDATE_ASSET_NAME = "OnionDeck.zip"

# Public mirrors. Each prefix is prepended to the original https:// URL.
# Direct GitHub is tried first; if it stalls or fails we walk down the list.
DOWNLOAD_MIRRORS = (
    "",                                   # direct
    "https://ghproxy.net/",
    "https://gh-proxy.com/",
    "https://ghfast.top/",
    "https://hub.gitmirror.com/",
    "https://github.moeyy.xyz/",
)

# "VPN RUSSIA" bridge list (igareck/vpn-configs-for-russia, TOR-BRIDGES).
VPN_RUSSIA_API = "https://api.github.com/repos/igareck/vpn-configs-for-russia/contents/TOR-BRIDGES/TOR_BRIDGES_TOP100.txt"
VPN_RUSSIA_RAW = "https://raw.githubusercontent.com/igareck/vpn-configs-for-russia/main/TOR-BRIDGES/TOR_BRIDGES_TOP100.txt"
VPN_RUSSIA_SOURCE = "vpn-russia"

CUSTOM_SOURCE = "custom"
CUSTOM_SOURCES = (CUSTOM_SOURCE, "custom list", VPN_RUSSIA_SOURCE, "vpn_russia", "vpnrussia")

DEFAULT_SOCKS_PORT = 9050
DEFAULT_HTTP_PORT = 9080

# Tor control protocol file names inside the Tor data directory.
CONTROL_PORT_FILE = "control_port.txt"
CONTROL_COOKIE_FILE = "control_auth_cookie"

STATUS_EVENT = "oniondeck_status"
LOG_EVENT = "oniondeck_log"
INSTALL_PROGRESS_EVENT = "oniondeck_install_progress"

POLL_INTERVAL_SECONDS = 3.0

# The interactive REPL prints "onionhop> " (or "onionhop [connected]> ") with no
# trailing newline and blocks for input; we use it as the command-done marker.
PROMPT_TOKEN_RE = re.compile(r"onionhop(?:\s\[connected\])?>\s")
PROMPT_END_RE = re.compile(r"onionhop(?:\s\[connected\])?>\s*\Z")
PROMPT_STRIP_RE = re.compile(r"^onionhop(?:\s\[connected\])?>\s*")

# Scraping (best effort; never relied on alone — see probes).
SOCKS_RE = re.compile(r"SOCKS\s+127\.0\.0\.1:(\d+)")
HTTP_RE = re.compile(r"HTTP\s+127\.0\.0\.1:(\d+)")
CONNECTED_RE = re.compile(r"Connected via\b.*SOCKS\s+127\.0\.0\.1:(\d+)")
EXIT_IP_RE = re.compile(r"Tor exit IP:\s*([0-9a-fA-F.:]+)")
ANSI_RE = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")

ENGINES = ("auto", "classic", "arti", "artihop")
BRIDGE_TYPES = (
    "automatic",
    "obfs4",
    "snowflake",
    "webtunnel",
    "conjure",
    "meek-azure",
    "dnstt",
    "vanilla",
    "custom",
)
BRIDGE_SOURCES = ("auto", "online", "collector", "offline", "custom", "vpn-russia")
PROXY_SCOPES = ("local", "socks", "system")
MODES = ("proxy", "tun")
DNS_PROVIDERS = (
    "auto",
    "cloudflare",
    "quad9",
    "adguard",
    "mullvad",
    "opendns",
    "google",
    "custom",
)
TUN_STACKS = ("gvisor", "mixed", "system")
TUN_CORES = ("sing-box", "xray")

DEFAULT_SETTINGS: Dict[str, Any] = {
    "cli_path": "",                 # explicit path to OnionHopV3.Cli; "" = autodetect
    "mode": "proxy",                # proxy | tun
    "proxy_scope": "local",         # local | socks | system   (proxy mode)
    "engine": "auto",               # auto | classic | arti | artihop
    "smart_connect": True,
    "bridges": False,
    "bridge_type": "automatic",
    "bridge_source": "auto",
    "sni": "",                      # comma-separated fronts for snowflake/meek/webtunnel
    "exit_country": "auto",
    "entry_country": "auto",
    "exit_fingerprint": "",
    "dns": "auto",
    "onion_dns_proxy": False,
    "snowflake_amp": False,
    "tun_core": "sing-box",
    "tun_stack": "gvisor",
    "lan": False,
    "lan_interface": "",
    "verify_tor": True,             # probe SOCKS + Tor control port independently
    "language": "ru",               # UI language: ru | en
    "custom_bridges": "",           # user-pasted bridge lines ("CUSTOM LIST")
    "vpn_russia_updated_at": 0,     # timestamp of the last fetched VPN RUSSIA list
}

# ---------------------------------------------------------------------------
# Small helpers
# ---------------------------------------------------------------------------


def _onoff(value: Any) -> str:
    return "on" if _as_bool(value) else "off"


def _as_bool(value: Any) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return value != 0
    if isinstance(value, str):
        return value.strip().lower() in ("1", "true", "on", "yes", "y")
    return bool(value)


def _clean_cc(value: Any) -> str:
    s = str(value or "").strip().lower()
    if s in ("", "auto", "automatic", "any", "*", "none"):
        return "auto"
    return s


def _expand(p: str) -> str:
    return os.path.abspath(os.path.expanduser(os.path.expandvars(p)))


def _strip_ansi(s: str) -> str:
    return ANSI_RE.sub("", s)


def _log(msg: str) -> None:
    try:
        decky.logger.info(msg)
    except Exception:
        print(msg, file=sys.stderr)


def _log_error(msg: str) -> None:
    """Always log failures with Decky's error level (C2)."""
    try:
        decky.logger.error(msg)
    except Exception:
        print(msg, file=sys.stderr)


def _safe(settings: Dict[str, Any], key: str, default: Any) -> Any:
    value = settings.get(key, default)
    return default if value is None else value


def _norm_newlines(text: str) -> str:
    return text.replace("\r\n", "\n").replace("\r", "\n")


class OnionDeckError(RuntimeError):
    """An expected, user-actionable backend failure."""

    def __init__(self, message: str, code: str = "error", hint: str = "") -> None:
        super().__init__(message)
        self.code = code
        self.hint = hint


def _safe_call(func):
    """
    Never let a plugin method raise across Decky's RPC boundary.

    Decky turns any backend exception into a raw "Python Error" toast.  A
    structured ``{ok: false, code, error}`` result lets the UI show a useful,
    localized message and keeps a traceback in the plugin log for diagnosis.
    """

    @functools.wraps(func)
    async def wrapper(self, *args, **kwargs):
        try:
            return await func(self, *args, **kwargs)
        except asyncio.CancelledError:
            raise
        except Exception as e:
            tb = traceback.format_exc()
            code = getattr(e, "code", "error")
            hint = getattr(e, "hint", "")
            message = str(e) or type(e).__name__
            _log(f"{func.__name__} failed [{code}]: {message}\n{tb}")
            try:
                self._last_error = {
                    "method": func.__name__,
                    "code": code,
                    "error": message,
                    "hint": hint,
                    "time": time.time(),
                    "traceback": tb[-4000:],
                }
            except Exception as e:
                _log_error(f"{func.__name__}: could not store last_error: {e}")
            return {"ok": False, "code": code, "error": message, "hint": hint, "method": func.__name__}

    return wrapper


# ---------------------------------------------------------------------------
# Downloads (with mirrors) and bridge lists
# ---------------------------------------------------------------------------

# GitHub rejects requests without a User-Agent (403).  Sent on *every* request,
# including mirrors, API calls and release downloads.
USER_AGENT = "Decky-OnionHop/1.2.2 (+OnionDeck)"
_HTTP_HEADERS = {
    "User-Agent": USER_AGENT,
    "Accept": "*/*",
}
_API_HEADERS = {**_HTTP_HEADERS, "Accept": "application/vnd.github+json"}

# B4: don't hit api.github.com more than needed (60 req/hour unauthenticated).
UPDATE_CACHE_TTL = 6 * 60 * 60
UPDATE_CACHE_STALE_TTL = 7 * 24 * 60 * 60

_BRIDGE_PREFIXES = (
    "obfs4 ", "snowflake ", "webtunnel ", "conjure ", "meek-azure ",
    "meek ", "dnstt ", "vanilla ", "bridge ",
)
_VANILLA_RE = re.compile(r"^(?:\[[0-9a-fA-F:]+\]|(?:\d{1,3}\.){3}\d{1,3}):\d+\s+[0-9A-Fa-f]{40}\b")


def parse_bridge_lines(text: str) -> List[str]:
    """Keep only plausible Tor bridge lines, drop comments + duplicates."""
    out: List[str] = []
    seen = set()
    for raw in _norm_newlines(text or "").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or line.startswith("//") or line.startswith(";"):
            continue
        low = line.lower()
        valid = low.startswith(_BRIDGE_PREFIXES) or bool(_VANILLA_RE.match(line))
        if valid and line not in seen:
            seen.add(line)
            out.append(line)
    return out


def mirror_urls(url: str) -> List[str]:
    """Direct URL first, then public proxy mirrors."""
    return [prefix + url if prefix else url for prefix in DOWNLOAD_MIRRORS]


def _host_of(url: str) -> str:
    try:
        return url.split("/")[2]
    except Exception:
        return url or "?"


def _safe_url(url: Any) -> str:
    """Drop signed/expiring query parameters before writing a URL to logs."""
    return str(url or "").split("?", 1)[0]


def _session_timeout(timeout: float) -> aiohttp.ClientTimeout:
    return aiohttp.ClientTimeout(total=timeout, connect=min(15.0, timeout), sock_read=timeout)


async def fetch_bytes_async(
    urls: List[str],
    timeout: float = 30.0,
    label: str = "download",
    progress: Optional[Callable[[int, Optional[int]], None]] = None,
    expected_size: Optional[int] = None,
) -> Tuple[bytes, str]:
    """
    Async, redirect-following binary download with full response validation.

    A single ClientSession is created per call and always closed by `async with`
    (A4).  GitHub's 302 -> objects.githubusercontent.com is followed explicitly
    with allow_redirects=True (A1).  Nothing blocks the Decky event loop (C1).
    """
    errors: List[str] = []
    async with aiohttp.ClientSession(headers=_HTTP_HEADERS, timeout=_session_timeout(timeout)) as session:
        for url in urls:
            host = _host_of(url)
            _log(f"{label}: GET {url}")
            try:
                async with session.get(url, allow_redirects=True) as resp:
                    ctype = str(resp.headers.get("Content-Type") or "")
                    clen_raw = resp.headers.get("Content-Length") or ""
                    try:
                        clen = int(clen_raw)
                    except Exception:
                        clen = 0
                    _log(
                        f"{label}: {host} status={resp.status} content-type={ctype or 'unset'} "
                        f"content-length={clen or 'unset'}"
                    )
                    if resp.status != 200:
                        snippet = (await resp.content.read(512)).decode("utf-8", errors="replace")
                        _log_error(
                            f"{label}: {host} HTTP {resp.status}; url={url}; "
                            f"body={snippet.replace(chr(10), ' ')[:200]!r}"
                        )
                        errors.append(f"{host}:HTTP {resp.status}")
                        continue
                    if "text/html" in ctype.lower():
                        snippet = (await resp.content.read(512)).decode("utf-8", errors="replace")
                        _log_error(
                            f"{label}: {host} returned HTML instead of a file; url={url}; "
                            f"body={snippet.replace(chr(10), ' ')[:200]!r}"
                        )
                        errors.append(f"{host}:HTML")
                        continue
                    # A mirror must not silently serve a truncated/different file.
                    if expected_size and clen and clen != expected_size:
                        _log_error(
                            f"{label}: {host} size mismatch: header={clen}, expected={expected_size}, url={url}"
                        )
                        errors.append(f"{host}:size {clen}!={expected_size}")
                        continue

                    total = clen or None
                    chunks: List[bytes] = []
                    received = 0
                    async for chunk in resp.content.iter_chunked(64 * 1024):
                        if not chunk:
                            continue
                        chunks.append(chunk)
                        received += len(chunk)
                        if progress is not None:
                            try:
                                progress(received, total)
                            except Exception as e:
                                _log_error(f"{label}: progress callback failed: {e}")
                    data = b"".join(chunks)
                    if not data:
                        _log_error(f"{label}: {host} empty body; url={url}")
                        errors.append(f"{host}:empty")
                        continue
                    if expected_size and len(data) != expected_size:
                        _log_error(
                            f"{label}: {host} size mismatch after download: got={len(data)}, "
                            f"expected={expected_size}, url={url}"
                        )
                        errors.append(f"{host}:size {len(data)}!={expected_size}")
                        continue
                    final = str(resp.url)
                    _log(f"{label}: OK via {_safe_url(url)} -> {_safe_url(final)}; status=200; bytes={len(data)}")
                    return data, final
            except (aiohttp.ClientError, asyncio.TimeoutError, OSError, ValueError) as e:
                _log_error(f"{label}: {host} request failed: {type(e).__name__}: {e}; url={url}")
                errors.append(f"{host}:{type(e).__name__}")
    raise RuntimeError(f"{label}: all sources failed ({', '.join(errors)})")


async def fetch_json_async(
    urls: List[str], timeout: float = 20.0, label: str = "metadata"
) -> Tuple[Dict[str, Any], str]:
    """Async GitHub API JSON request with User-Agent and 403/rate-limit logging."""
    errors: List[str] = []
    async with aiohttp.ClientSession(headers=_API_HEADERS, timeout=_session_timeout(timeout)) as session:
        for url in urls:
            host = _host_of(url)
            _log(f"{label}: GET {url}")
            try:
                async with session.get(url, allow_redirects=True) as resp:
                    ctype = str(resp.headers.get("Content-Type") or "")
                    _log(f"{label}: {host} status={resp.status} content-type={ctype or 'unset'}")
                    if resp.status != 200:
                        snippet = (await resp.content.read(512)).decode("utf-8", errors="replace")
                        _log_error(
                            f"{label}: {host} HTTP {resp.status}; url={url}; "
                            f"body={snippet.replace(chr(10), ' ')[:200]!r}"
                        )
                        errors.append(f"{host}:HTTP {resp.status}")
                        continue
                    if "text/html" in ctype.lower():
                        _log_error(f"{label}: {host} returned HTML instead of JSON; url={url}")
                        errors.append(f"{host}:HTML")
                        continue
                    text = await resp.text()
                    data = json.loads(text)
                    if not isinstance(data, dict):
                        raise ValueError("JSON response is not an object")
                    _log(f"{label}: OK via {_safe_url(url)} -> {_safe_url(resp.url)}; bytes={len(text)}")
                    return data, str(resp.url)
            except (aiohttp.ClientError, asyncio.TimeoutError, OSError, ValueError) as e:
                _log_error(f"{label}: {host} request failed: {type(e).__name__}: {e}; url={url}")
                errors.append(f"{host}:{type(e).__name__}")
    raise RuntimeError(f"{label}: all sources failed ({', '.join(errors)})")


async def fetch_text_async(
    urls: List[str], timeout: float = 20.0, label: str = "page", max_bytes: int = 512 * 1024
) -> Tuple[str, str]:
    """Async GET used only for the releases/latest tag fallback (HTML allowed)."""
    errors: List[str] = []
    async with aiohttp.ClientSession(headers=_HTTP_HEADERS, timeout=_session_timeout(timeout)) as session:
        for url in urls:
            host = _host_of(url)
            _log(f"{label}: GET {url}")
            try:
                async with session.get(url, allow_redirects=True) as resp:
                    ctype = str(resp.headers.get("Content-Type") or "")
                    _log(f"{label}: {host} status={resp.status} content-type={ctype or 'unset'}")
                    if resp.status != 200:
                        snippet = (await resp.content.read(256)).decode("utf-8", errors="replace")
                        _log_error(
                            f"{label}: {host} HTTP {resp.status}; url={url}; "
                            f"body={snippet.replace(chr(10), ' ')[:200]!r}"
                        )
                        errors.append(f"{host}:HTTP {resp.status}")
                        continue
                    body = (await resp.content.read(max_bytes)).decode("utf-8", errors="replace")
                    _log(f"{label}: OK via {_safe_url(url)} -> {_safe_url(resp.url)}; bytes={len(body)}")
                    return body, str(resp.url)
            except (aiohttp.ClientError, asyncio.TimeoutError, OSError, ValueError) as e:
                _log_error(f"{label}: {host} request failed: {type(e).__name__}: {e}; url={url}")
                errors.append(f"{host}:{type(e).__name__}")
    raise RuntimeError(f"{label}: all sources failed ({', '.join(errors)})")


def update_json_file(path: str, patch: Dict[str, Any]) -> Dict[str, Any]:
    """Atomically merge `patch` into a JSON file (preserving other keys)."""
    data: Dict[str, Any] = {}
    try:
        with open(path, "r", encoding="utf-8") as f:
            loaded = json.load(f)
        if isinstance(loaded, dict):
            data = loaded
    except Exception:
        data = {}
    data.update(patch)
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, sort_keys=True)
    os.replace(tmp, path)
    return data


# ---------------------------------------------------------------------------
# Connect-command construction (pure, unit-testable)
# ---------------------------------------------------------------------------


def build_connect_args(settings: Dict[str, Any], overrides: Optional[Dict[str, Any]] = None) -> List[str]:
    s: Dict[str, Any] = dict(DEFAULT_SETTINGS)
    s.update(settings or {})
    if overrides:
        s.update(overrides)

    mode = "tun" if str(_safe(s, "mode", "proxy")).lower() == "tun" else "proxy"
    engine = str(_safe(s, "engine", "auto")).lower()
    if engine not in ENGINES:
        engine = "auto"
    proxy_scope = str(_safe(s, "proxy_scope", "local")).lower()
    if proxy_scope not in PROXY_SCOPES:
        proxy_scope = "local"
    bridge_type = str(_safe(s, "bridge_type", "automatic")).lower()
    if bridge_type not in BRIDGE_TYPES:
        bridge_type = "automatic"
    raw_bridge_source = str(_safe(s, "bridge_source", "auto")).strip().lower()
    # plugin-level lists are written into OnionHop's own "Custom list" source
    custom_source = raw_bridge_source in CUSTOM_SOURCES
    bridge_source = "custom" if custom_source else raw_bridge_source
    if bridge_source not in BRIDGE_SOURCES:
        bridge_source = "auto"
    dns = str(_safe(s, "dns", "auto")).lower()
    if dns not in DNS_PROVIDERS:
        dns = "auto"
    tun_stack = str(_safe(s, "tun_stack", "gvisor")).lower()
    if tun_stack not in TUN_STACKS:
        tun_stack = "gvisor"
    tun_core = str(_safe(s, "tun_core", "sing-box")).lower()
    if tun_core not in TUN_CORES:
        tun_core = "sing-box"

    args: List[str] = ["connect"]
    args += ["--smart", _onoff(_as_bool(_safe(s, "smart_connect", True)))]
    args += ["--mode", mode]
    if mode == "tun":
        args += ["--tun-core", tun_core]
        args += ["--tun-stack", tun_stack]
    else:
        args += ["--proxy-scope", proxy_scope]
    args += ["--engine", engine]
    use_bridges = _as_bool(_safe(s, "bridges", False)) or custom_source
    args += ["--bridges", _onoff(use_bridges)]
    args += ["--bridge-type", bridge_type]
    args += ["--bridge-source", bridge_source]
    sni = str(_safe(s, "sni", "")).strip()
    if sni:
        args += ["--sni", sni]
    args += ["--exit", _clean_cc(_safe(s, "exit_country", "auto"))]
    args += ["--entry", _clean_cc(_safe(s, "entry_country", "auto"))]
    fp = str(_safe(s, "exit_fingerprint", "")).strip().lstrip("$").replace(" ", "")
    if fp:
        args += ["--exit-fingerprint", fp]
    args += ["--dns", dns]
    args += ["--onion-dns-proxy", _onoff(_as_bool(_safe(s, "onion_dns_proxy", False)))]
    args += ["--snowflake-amp", _onoff(_as_bool(_safe(s, "snowflake_amp", False)))]
    if _as_bool(_safe(s, "lan", False)):
        args += ["--lan", "on"]
        iface = str(_safe(s, "lan_interface", "")).strip()
        if iface:
            args += ["--lan-interface", iface]
    return args


# ---------------------------------------------------------------------------
# Tor control helpers
# ---------------------------------------------------------------------------


def _getinfo_value(replies: List[str], key: str) -> Optional[str]:
    prefix = key + "="
    for line in replies:
        for tag in ("250-", "250+", "250 "):
            if line.startswith(tag + prefix):
                return line[len(tag) + len(prefix):].strip()
    return None


def _as_int(v: Optional[str]) -> Optional[int]:
    try:
        return int(str(v).strip())
    except Exception:
        return None


# ---------------------------------------------------------------------------
# OnionHopManager
# ---------------------------------------------------------------------------


class OnionHopManager:
    """Owns the OnionHopV3.Cli child process and exposes truthful status."""

    def __init__(self) -> None:
        self.proc: Optional[asyncio.subprocess.Process] = None
        self.cmd_lock = asyncio.Lock()
        self.cli_path: Optional[str] = None

        self.output: collections.deque = collections.deque(maxlen=400)   # recent lines
        self.logs: collections.deque = collections.deque(maxlen=400)
        self._linebuf = ""                 # incomplete trailing line
        self._last_json: Optional[Dict[str, Any]] = None

        self.socks_port = DEFAULT_SOCKS_PORT
        self.http_port: Optional[int] = DEFAULT_HTTP_PORT
        self.exit_ip: Optional[str] = None

        self.cli_connected = False         # scraped from CLI output/JSON
        self._connecting = False
        self.scraped_status: Optional[str] = None
        self.system_proxy: Optional[bool] = None
        self.last_connect_output: List[str] = []

        self._base_data_dir: Optional[str] = None
        self.status: Dict[str, Any] = self._empty_status()

    # ---- status -----------------------------------------------------------

    def _empty_status(self) -> Dict[str, Any]:
        return {
            "cli_found": False,
            "cli_path": None,
            "cli_running": False,
            "cli_version": None,
            "connected": False,
            "connecting": False,
            "connection_status": "Disconnected",
            "status_message": "",
            "ip": None,
            "socks": f"127.0.0.1:{DEFAULT_SOCKS_PORT}",
            "socks_open": False,
            "http": f"127.0.0.1:{DEFAULT_HTTP_PORT}",
            "http_open": False,
            "mode": "proxy",
            "engine": "auto",
            "tor_engine": None,
            # independent probes:
            "tor_control_available": False,
            "tor_control_error": None,
            "tor_bootstrap": None,        # e.g. 100 when bootstrapped
            "tor_bootstrap_summary": None,
            "tor_version": None,
            "bytes_read": None,
            "bytes_written": None,
            "tor_listeners_socks": None,
            "lan": False,
            "system_proxy": None,
            "checked_at": None,
        }

    # ---- discovery --------------------------------------------------------

    def find_cli(self, configured: str = "") -> Optional[str]:
        candidates: List[str] = []
        if configured:
            candidates.append(_expand(configured))
        env = os.environ.get("ONIONHOP_CLI") or os.environ.get("ONIONHOP_CLI_PATH")
        if env:
            candidates.append(_expand(env))
        for name in CLI_BINARY_NAMES:
            found = shutil.which(name)
            if found:
                candidates.append(found)
        for d in CLI_SEARCH_DIRS:
            base = _expand(d)
            for name in CLI_BINARY_NAMES:
                candidates.append(os.path.join(base, name))
        managed = os.path.join(self.runtime_dir(), "onionhop-cli")
        if os.path.isdir(managed):
            for root, _dirs, files in os.walk(managed):
                for name in CLI_BINARY_NAMES:
                    if name in files:
                        candidates.append(os.path.join(root, name))
        try:
            plugin_dir = decky.DECKY_PLUGIN_DIR
            for root, _dirs, files in os.walk(plugin_dir):
                if "node_modules" in root:
                    continue
                for name in CLI_BINARY_NAMES:
                    if name in files:
                        candidates.append(os.path.join(root, name))
        except Exception as e:
            _log_error(f"CLI discovery: plugin dir scan failed: {e}")
        for cand in candidates:
            try:
                if os.path.isfile(cand) and os.access(cand, os.X_OK):
                    return cand
            except Exception:
                continue
        return None

    def runtime_dir(self) -> str:
        try:
            d = decky.DECKY_PLUGIN_RUNTIME_DIR
        except Exception:
            d = tempfile.gettempdir()
        os.makedirs(d, exist_ok=True)
        return d

    def settings_dir(self) -> str:
        try:
            d = decky.DECKY_PLUGIN_SETTINGS_DIR
        except Exception:
            d = os.path.join(tempfile.gettempdir(), "oniondeck-settings")
        os.makedirs(d, exist_ok=True)
        return d

    def user_home(self) -> str:
        for attr in ("DECKY_USER_HOME", "HOME"):
            try:
                v = getattr(decky, attr)
                if v:
                    return v
            except Exception as e:
                _log_error(f"could not read {attr}: {e}")
        return os.path.expanduser("~")

    # ---- OnionHop private instance dirs ----------------------------------

    def onionhop_env(self) -> Dict[str, str]:
        """A private XDG sandbox so we never collide with a GUI OnionHop."""
        root = os.path.join(self.runtime_dir(), "onionhop")
        data = os.path.join(root, "data")
        config = os.path.join(root, "config")
        home = os.path.join(root, "home")
        cache = os.path.join(root, "cache")
        for d in (data, config, home, cache):
            os.makedirs(d, exist_ok=True)
        env = os.environ.copy()
        env["HOME"] = self.user_home()
        env["XDG_DATA_HOME"] = data
        env["XDG_CONFIG_HOME"] = config
        env["XDG_CACHE_HOME"] = cache
        env["DOTNET_CLI_TELEMETRY_OPTOUT"] = "1"
        env["DOTNET_NOLOGO"] = "1"
        env["DOTNET_SKIP_FIRST_TIME_EXPERIENCE"] = "1"
        # No ANSI colour codes around the "onionhop> " prompt when stdout is a pipe.
        env["NO_COLOR"] = "1"
        env["FORCE_COLOR"] = "0"
        env["DOTNET_SYSTEM_CONSOLE_ALLOW_ANSI_COLOR_REDIRECTION"] = "0"
        self._base_data_dir = os.path.join(data, "OnionHop")   # OnionHop appends "OnionHop"
        return env

    def tor_data_dir(self) -> str:
        if not self._base_data_dir:
            self._base_data_dir = os.path.join(self.runtime_dir(), "onionhop", "data", "OnionHop")
        return os.path.join(self._base_data_dir, "tor-data")

    # ---- process lifecycle ------------------------------------------------

    def is_running(self) -> bool:
        return self.proc is not None and self.proc.returncode is None

    async def start_cli(
        self, cli_path: str, sudo_password: Optional[str] = None, run_as_user: Optional[str] = None
    ) -> None:
        if self.is_running():
            return
        env = self.onionhop_env()
        # Decky's backend normally already is root; only if it isn't do we
        # re-exec through sudo -S with the password supplied in the modal.
        need_sudo = bool(sudo_password and run_as_user and hasattr(os, "geteuid") and os.geteuid() != 0)
        argv = ["sudo", "-S", "-u", run_as_user, cli_path] if need_sudo else [cli_path]
        _log(f"starting {cli_path}" + (" via sudo" if need_sudo else ""))
        self.proc = await asyncio.create_subprocess_exec(
            *argv,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.STDOUT,
            env=env,
            cwd=self.runtime_dir(),
            start_new_session=True,    # own process group so we can clean up Tor/sing-box children
        )
        if need_sudo and self.proc.stdin:
            self.proc.stdin.write((sudo_password + "\n").encode("utf-8"))
            await self.proc.stdin.drain()
            await asyncio.sleep(0.2)
        self.cli_path = cli_path
        self._linebuf = ""
        try:
            await self._read_initial_prompt(timeout=10.0)   # consume banner + first idle prompt
        except Exception as e:
            _log(f"initial prompt failed: {e}")
            if not self.is_running():
                tail = "\n".join(list(self.output)[-10:])
                self.proc = None
                raise RuntimeError(
                    f"OnionHop CLI exited during startup ({type(e).__name__}: {e})" + (f"\n{tail}" if tail else "")
                )
        for command, timeout in (("json on", 10.0), ("logs off", 8.0)):
            try:
                await self._run_cli_command(command, timeout=timeout)
            except Exception as e:
                _log(f"{command} failed: {e}")
                if not self.is_running():
                    break
        if not self.is_running():
            tail = "\n".join(list(self.output)[-10:])
            self.proc = None
            raise RuntimeError("OnionHop CLI is not running after startup" + (f"\n{tail}" if tail else ""))

    async def stop_cli(self) -> None:
        proc = self.proc
        if proc is None:
            return
        try:
            await self._run_cli_command("disconnect", timeout=15.0)
        except Exception as e:
            _log_error(f"CLI shutdown: disconnect command failed: {e}")
        try:
            if proc.returncode is None:
                proc.terminate()      # SIGTERM; OnionHop disconnects Tor cleanly
                try:
                    await asyncio.wait_for(proc.wait(), timeout=8)
                except asyncio.TimeoutError:
                    proc.kill()
                    await proc.wait()
        except ProcessLookupError:
            pass
        # kill any leftover grandchildren (tor / sing-box) in our process group
        try:
            os.killpg(proc.pid, signal.SIGTERM)
        except Exception as e:
            _log_error(f"CLI shutdown: killpg failed: {e}")
        self.proc = None
        self.cli_connected = False

    # ---- output parsing ---------------------------------------------------

    def _feed_lines(self, text: str) -> None:
        text = _norm_newlines(text)
        self._linebuf += text
        while "\n" in self._linebuf:
            line, self._linebuf = self._linebuf.split("\n", 1)
            self._handle_line(line)

    def _handle_line(self, line: str) -> None:
        clean = PROMPT_STRIP_RE.sub("", _strip_ansi(line)).strip()
        if not clean:
            return
        self.output.append(clean)
        self.logs.append(clean)

        m = SOCKS_RE.search(clean)
        if m:
            self.socks_port = int(m.group(1))
        m = HTTP_RE.search(clean)
        if m:
            self.http_port = int(m.group(1))
        m = EXIT_IP_RE.search(clean)
        if m:
            self.exit_ip = m.group(1)
        m = CONNECTED_RE.search(clean)
        if m:
            self.socks_port = int(m.group(1))
            self.cli_connected = True

        if clean.startswith("{") and clean.endswith("}"):
            try:
                data = json.loads(clean)
                if isinstance(data, dict):
                    self._last_json = data
                    if "connected" in data:
                        self.cli_connected = bool(data.get("connected"))
                        self.scraped_status = data.get("status")
                        ip = data.get("ip")
                        if ip and ip not in ("--", ""):
                            self.exit_ip = ip
                        if isinstance(data.get("socks"), int):
                            self.socks_port = data["socks"]
            except Exception as e:
                _log_error(f"CLI output: invalid JSON line: {e}")

        m = re.search(r"System proxy\s*:?\s*(ON|off)", clean, re.IGNORECASE)
        if m:
            self.system_proxy = m.group(1).upper() == "ON"

        if "Connection failed" in clean or "did not connect" in clean:
            self.cli_connected = False
        if clean.startswith("✓ Connected") or clean.startswith("Connected via"):
            self.cli_connected = True
        if re.match(r"^[•*]?\s*disconnected", clean, re.IGNORECASE) or clean.lower() in ("disconnected", "disconnected."):
            self.cli_connected = False

    # ---- command channel --------------------------------------------------

    async def _send(self, command: str) -> None:
        proc = self.proc
        if proc is None or proc.stdin is None or proc.returncode is not None:
            raise RuntimeError("OnionHop CLI is not running")
        proc.stdin.write((command + "\n").encode("utf-8"))
        await proc.stdin.drain()

    async def _read_until_prompt(self, timeout: float) -> str:
        """
        Read raw output until the REPL prints its prompt at end-of-stream.

        The REPL prints an idle prompt before reading our line and another after
        the command finishes; we only stop on a prompt that follows some output
        (a newline) *and* sits at the very end, so the idle one can't trigger us.
        """
        assert self.proc and self.proc.stdout
        reader = self.proc.stdout
        work = ""
        deadline = time.monotonic() + timeout
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise asyncio.TimeoutError("timed out waiting for OnionHop CLI prompt")
            try:
                chunk = await asyncio.wait_for(reader.read(4096), remaining)
            except asyncio.TimeoutError:
                raise asyncio.TimeoutError("timed out waiting for OnionHop CLI prompt")
            if not chunk:   # EOF
                if not self.is_running():
                    raise RuntimeError("OnionHop CLI exited unexpectedly")
                await asyncio.sleep(0.02)
                continue
            work += _norm_newlines(chunk.decode("utf-8", errors="replace"))
            if self._command_finished(work):
                return work

    @staticmethod
    def _command_finished(work: str) -> bool:
        # post-command prompt at end-of-stream AND some output (newline) produced
        return bool(PROMPT_END_RE.search(work) and "\n" in work)

    async def _read_initial_prompt(self, timeout: float) -> str:
        """Consume banner + first idle prompt (no output-newline requirement)."""
        assert self.proc and self.proc.stdout
        reader = self.proc.stdout
        work = ""
        deadline = time.monotonic() + timeout
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise asyncio.TimeoutError("timed out waiting for OnionHop CLI prompt")
            chunk = await asyncio.wait_for(reader.read(4096), remaining)
            if not chunk:
                if not self.is_running():
                    raise RuntimeError("OnionHop CLI exited unexpectedly")
                await asyncio.sleep(0.02)
                continue
            work += _norm_newlines(chunk.decode("utf-8", errors="replace"))
            if PROMPT_END_RE.search(work):
                self._feed_lines(PROMPT_END_RE.sub("", work))
                return work

    async def _run_cli_command(self, command: str, timeout: float = 60.0) -> List[str]:
        """Send one interactive command; return lines it produced."""
        async with self.cmd_lock:
            before = len(self.output)
            await self._send(command)
            body = await self._read_until_prompt(timeout)
            body = PROMPT_END_RE.sub("", body)
            self._feed_lines(body)
            return list(self.output)[before:]

    # ---- probes -----------------------------------------------------------

    async def _tcp_open(self, host: str, port: int, timeout: float = 0.6) -> bool:
        try:
            _reader, writer = await asyncio.wait_for(asyncio.open_connection(host, port), timeout)
            writer.close()
            try:
                await writer.wait_closed()
            except Exception as e:
                _log_error(f"writer.close failed: {e}")
            return True
        except Exception:
            return False

    async def socks5_check(self, port: int, host: str = "127.0.0.1", timeout: float = 2.0) -> bool:
        """True if a SOCKS5 server answers the greeting."""
        try:
            reader, writer = await asyncio.wait_for(asyncio.open_connection(host, port), timeout)
            try:
                writer.write(b"\x05\x01\x00")
                await writer.drain()
                resp = await asyncio.wait_for(reader.readexactly(2), timeout)
                return resp == b"\x05\x00"
            finally:
                writer.close()
                try:
                    await writer.wait_closed()
                except Exception as e:
                    _log_error(f"writer.close failed: {e}")
        except Exception:
            return False

    async def socks5_connect_check(
        self, port: int, dest_host: str = "check.torproject.org", dest_port: int = 443, timeout: float = 8.0
    ) -> bool:
        """True if SOCKS5 CONNECT (remote DNS) succeeds => a working Tor circuit."""
        try:
            reader, writer = await asyncio.wait_for(asyncio.open_connection("127.0.0.1", port), timeout)
            try:
                writer.write(b"\x05\x01\x00")
                await writer.drain()
                if await asyncio.wait_for(reader.readexactly(2), timeout) != b"\x05\x00":
                    return False
                host_b = dest_host.encode("idna")
                writer.write(b"\x05\x01\x00\x03" + bytes([len(host_b)]) + host_b + dest_port.to_bytes(2, "big"))
                await writer.drain()
                head = await asyncio.wait_for(reader.readexactly(4), timeout)
                if head[1] != 0x00:
                    return False
                atyp = head[3]
                if atyp == 0x01:
                    await asyncio.wait_for(reader.readexactly(4), timeout)
                elif atyp == 0x03:
                    ln = (await asyncio.wait_for(reader.readexactly(1), timeout))[0]
                    await asyncio.wait_for(reader.readexactly(ln), timeout)
                elif atyp == 0x04:
                    await asyncio.wait_for(reader.readexactly(16), timeout)
                await asyncio.wait_for(reader.readexactly(2), timeout)
                return True
            finally:
                writer.close()
                try:
                    await writer.wait_closed()
                except Exception as e:
                    _log_error(f"writer.close failed: {e}")
        except Exception:
            return False

    async def tor_control(self, commands: List[str], timeout: float = 4.0) -> List[str]:
        """Minimal Tor control-port client with cookie auth. Returns reply lines."""
        data_dir = self.tor_data_dir()
        port = self._read_control_port(os.path.join(data_dir, CONTROL_PORT_FILE))
        if not port:
            raise RuntimeError("no Tor control port (not connected / classic engine not active)")
        cookie_hex = self._read_cookie_hex(os.path.join(data_dir, CONTROL_COOKIE_FILE))
        reader, writer = await asyncio.wait_for(asyncio.open_connection(port[0], port[1]), timeout)
        try:
            writer.write(("AUTHENTICATE " + cookie_hex + "\r\n").encode("utf-8"))
            await writer.drain()
            reply = await asyncio.wait_for(reader.readline(), timeout)
            if not reply.startswith(b"250"):
                raise RuntimeError("Tor control authentication failed: " + reply.decode(errors="replace").strip())
            replies: List[str] = []
            for cmd in commands:
                writer.write((cmd + "\r\n").encode("utf-8"))
                await writer.drain()
                while True:
                    line_b = await asyncio.wait_for(reader.readline(), timeout)
                    if not line_b:
                        break
                    line = line_b.decode("utf-8", errors="replace").rstrip("\r\n")
                    replies.append(line)
                    if re.match(r"^\d{3} ", line):
                        break
            writer.write(b"QUIT\r\n")
            await writer.drain()
            return replies
        finally:
            writer.close()
            try:
                await writer.wait_closed()
            except Exception as e:
                _log_error(f"writer.close failed: {e}")

    def _read_control_port(self, path: str) -> Optional[Tuple[str, int]]:
        try:
            with open(path, "r", encoding="utf-8", errors="replace") as f:
                content = f.read().strip()
            m = re.search(r"PORT=([0-9.]+):(\d+)", content)
            if m:
                return (m.group(1), int(m.group(2)))
            m = re.search(r"(\d+)", content)
            if m:
                return ("127.0.0.1", int(m.group(1)))
        except Exception:
            return None
        return None

    def _read_cookie_hex(self, path: str) -> str:
        try:
            with open(path, "rb") as f:
                return f.read().hex()
        except Exception:
            return ""

    async def tor_info(self) -> Dict[str, Any]:
        info: Dict[str, Any] = {"tor_control_available": False, "tor_control_error": None}
        try:
            version_replies = await self.tor_control(["GETINFO version"])
            info["tor_control_available"] = True
            info["tor_version"] = _getinfo_value(version_replies, "version")
            boot_replies = await self.tor_control(["GETINFO status/bootstrap-phase"])
            phase = _getinfo_value(boot_replies, "status/bootstrap-phase") or ""
            info["tor_bootstrap_summary"] = phase
            m = re.search(r"PROGRESS=(\d+)", phase)
            info["tor_bootstrap"] = int(m.group(1)) if m else None
            traffic = await self.tor_control(["GETINFO traffic/read", "GETINFO traffic/written"])
            info["bytes_read"] = _as_int(_getinfo_value(traffic, "traffic/read"))
            info["bytes_written"] = _as_int(_getinfo_value(traffic, "traffic/written"))
            listeners = await self.tor_control(["GETINFO net/listeners/socks"])
            info["tor_listeners_socks"] = _getinfo_value(listeners, "net/listeners/socks")
        except Exception as e:
            info["tor_control_error"] = str(e)
        return info

    # ---- status assembly --------------------------------------------------

    async def refresh_status(self, settings: Dict[str, Any], poll_cli: bool = True) -> Dict[str, Any]:
        if self.is_running() and poll_cli:
            try:
                await self._run_cli_command("status", timeout=15.0)
            except Exception as e:
                _log(f"status poll failed: {e}")

        socks_open = await self.socks5_check(self.socks_port)
        http_open = await self._tcp_open("127.0.0.1", self.http_port or DEFAULT_HTTP_PORT, 0.5) if self.http_port else False
        verify_tor = _as_bool(_safe(settings, "verify_tor", True))
        tor = await self.tor_info() if verify_tor else {}

        cli_says_connected = bool(self.cli_connected)
        # Truthful "connected": Tor SOCKS actually answers AND OnionHop reports connected.
        connected = bool(socks_open) and bool(cli_says_connected or tor.get("tor_control_available"))
        scraped = self.scraped_status or ("Connected" if self.cli_connected else "Disconnected")

        status = self._empty_status()
        status.update({
            "cli_found": self.cli_path is not None,
            "cli_path": self.cli_path,
            "cli_running": self.is_running(),
            "connected": connected,
            "connecting": bool(self._connecting) and not connected,
            "connection_status": scraped,
            "status_message": self.output[-1] if self.output else "",
            "ip": self.exit_ip,
            "socks": f"127.0.0.1:{self.socks_port}",
            "socks_open": socks_open,
            "http": f"127.0.0.1:{self.http_port}" if self.http_port else None,
            "http_open": http_open,
            "mode": _safe(settings, "mode", "proxy"),
            "engine": _safe(settings, "engine", "auto"),
            "system_proxy": self.system_proxy,
            "checked_at": time.time(),
        })
        status.update(tor)
        self.status = status
        return status

    # ---- OnionHop control commands ---------------------------------------

    async def connect(self, settings: Dict[str, Any], overrides: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        self._connecting = True
        args = build_connect_args(settings, overrides)
        command = " ".join(args)
        _log("sending: " + command)
        before = len(self.output)
        try:
            await self._run_cli_command(command, timeout=300.0)
        finally:
            self._connecting = False
        tail = list(self.output)[before:]
        self.last_connect_output = tail[-40:]
        ok = self.cli_connected and await self.socks5_check(self.socks_port, timeout=3.0)
        return {"ok": bool(ok), "connected": bool(ok), "output": tail[-40:], "socks": f"127.0.0.1:{self.socks_port}"}

    async def disconnect(self) -> Dict[str, Any]:
        try:
            await self._run_cli_command("disconnect", timeout=30.0)
        except Exception as e:
            _log(f"disconnect command failed: {e}")
        self.cli_connected = False
        self._connecting = False
        self.scraped_status = "Disconnected"
        self._last_json = None
        self.exit_ip = None
        return {"ok": True}

    async def new_identity(self) -> Dict[str, Any]:
        before = len(self.output)
        try:
            await self._run_cli_command("newnym", timeout=30.0)
            return {"ok": True, "output": list(self.output)[before:][-10:]}
        except Exception as e:
            try:
                await self.tor_control(["SIGNAL NEWNYM"])
                return {"ok": True, "output": ["SIGNAL NEWNYM via Tor control port"]}
            except Exception as e2:
                return {"ok": False, "error": f"{e}; fallback: {e2}"}

    async def set_exit_country(self, cc: str) -> Dict[str, Any]:
        cc_n = _clean_cc(cc)
        before = len(self.output)
        await self._run_cli_command(f"exit-country {cc_n}", timeout=60.0)
        return {"ok": True, "country": cc_n, "output": list(self.output)[before:][-10:]}

    async def set_system_proxy(self, enabled: bool) -> Dict[str, Any]:
        before = len(self.output)
        try:
            await self._run_cli_command(f"proxy {_onoff(enabled)}", timeout=15.0)
            self.system_proxy = _as_bool(enabled)
            return {"ok": True, "enabled": self.system_proxy, "output": list(self.output)[before:][-10:]}
        except Exception as e:
            return {"ok": False, "error": str(e)}

    async def snowflake_start(self, capacity: int = 0) -> Dict[str, Any]:
        before = len(self.output)
        cap = max(0, int(capacity or 0))
        await self._run_cli_command(f"snowflake start {cap}", timeout=60.0)
        return {"ok": True, "output": list(self.output)[before:][-15:]}

    async def snowflake_stop(self) -> Dict[str, Any]:
        before = len(self.output)
        await self._run_cli_command("snowflake stop", timeout=30.0)
        return {"ok": True, "output": list(self.output)[before:][-10:]}

    async def snowflake_status(self) -> Dict[str, Any]:
        before = len(self.output)
        try:
            await self._run_cli_command("snowflake status", timeout=15.0)
            out = list(self.output)[before:]
            running = any(re.search(r"running\s*:\s*true|serving\s*\(", l, re.IGNORECASE) for l in out)
            return {"ok": True, "running": running, "output": out[-15:]}
        except Exception as e:
            return {"ok": False, "error": str(e)}

    async def scan_bridges(self, bridge_type: str = "obfs4", count: int = 200) -> Dict[str, Any]:
        before = len(self.output)
        bt = bridge_type if bridge_type in BRIDGE_TYPES and bridge_type != "automatic" else "obfs4"
        n = max(1, min(int(count or 200), 1000))
        await self._run_cli_command(f"scan {bt} {n}", timeout=300.0)
        return {"ok": True, "output": list(self.output)[before:][-60:]}

    async def update_bridges(self) -> Dict[str, Any]:
        before = len(self.output)
        await self._run_cli_command("update-bridges", timeout=120.0)
        return {"ok": True, "output": list(self.output)[before:][-30:]}

    async def ensure_deps(self) -> Dict[str, Any]:
        before = len(self.output)
        await self._run_cli_command("deps", timeout=600.0)
        out = list(self.output)[before:]
        ok = any("Dependencies are ready" in l for l in out)
        return {"ok": ok, "output": out[-30:]}

    async def version(self) -> Optional[str]:
        try:
            before = len(self.output)
            await self._run_cli_command("version", timeout=8.0)
            for line in list(self.output)[before:]:
                if "OnionHop CLI" in line:
                    return line.strip()
        except Exception as e:
            _log_error(f"CLI version probe failed: {e}")
        return None

    async def install_onionhop(
        self,
        tag: str = "",
        asset_url: str = "",
        progress: Optional[Callable[[str, int, Optional[int], str], None]] = None,
    ) -> Dict[str, Any]:
        """Download the official OnionHopCLI linux package from GitHub releases."""
        return await _install_onionhop_async(self.runtime_dir(), tag, asset_url, progress)


# ---------------------------------------------------------------------------
# OnionHop CLI installer (blocking; runs in a thread)
# ---------------------------------------------------------------------------


def _detect_arch() -> str:
    m = platform.machine().lower()
    if m in ("aarch64", "arm64"):
        return "arm64"
    if m in ("x86_64", "amd64"):
        return "x64"
    return m or "x64"


async def _resolve_latest_release_async() -> Dict[str, Any]:
    """Async GitHub API lookup, then releases-page/tag fallback through mirrors."""
    errors: List[str] = []
    try:
        data, used = await fetch_json_async(
            mirror_urls(ONIONHOP_GITHUB_LATEST), 20.0, "OnionHop release API"
        )
        if data.get("tag_name"):
            _log(f"OnionHop release metadata via {used}: tag={data['tag_name']}")
            return data
    except Exception as e:
        _log_error(f"OnionHop release API failed: {type(e).__name__}: {e}")
        errors.append(f"api:{e}")

    for url in mirror_urls(ONIONHOP_RELEASES_LATEST):
        try:
            body, final = await fetch_text_async(
                [url], 20.0, "OnionHop releases page", 512 * 1024
            )
            match = re.search(r"/releases/tag/([^/?#\"'<> ]+)", final)
            if not match:
                match = re.search(r"/releases/tag/([^/?#\"'<> ]+)", body)
            if match:
                tag = match.group(1)
                _log(f"OnionHop release tag via {url}: {tag}")
                return {"tag_name": tag, "assets": []}
        except Exception as e:
            _log_error(f"OnionHop release page failed via {url}: {type(e).__name__}: {e}")
            errors.append(f"{_host_of(url)}:{e}")
    raise RuntimeError("не удалось получить информацию о релизе (" + ", ".join(errors) + ")")


def _finalize_onionhop_cli(data: bytes, target_dir: str, asset_name: str, arch: str) -> str:
    """Blocking unpack + chmod, called via asyncio.to_thread (never on the loop)."""
    try:
        os.makedirs(target_dir, exist_ok=True)
    except Exception as e:
        _log_error(f"CLI install: cannot create target dir {target_dir}: {e}")
        raise
    with tempfile.TemporaryDirectory() as td:
        archive = os.path.join(td, "onionhop-cli.tar.gz")
        with open(archive, "wb") as f:
            f.write(data)
        with tarfile.open(archive, "r:gz") as tf:
            tf.extractall(target_dir)

    cli = ""
    for root, _dirs, files in os.walk(target_dir):
        for name in CLI_BINARY_NAMES:
            if name in files:
                cli = os.path.join(root, name)
                break
        if cli:
            break
    if not cli:
        raise RuntimeError(f"В архиве {asset_name} не найден OnionHopV3.Cli для linux-{arch}")
    try:
        os.chmod(cli, 0o755)
        for root, _dirs, files in os.walk(os.path.dirname(cli)):
            for name in files:
                path = os.path.join(root, name)
                if os.access(path, os.R_OK) and not os.access(path, os.X_OK):
                    os.chmod(path, 0o755)
    except Exception as e:
        _log_error(f"CLI install: chmod failed for {cli}: {e}")
    _log(f"CLI install: extracted {asset_name} ({len(data)} bytes) -> {target_dir}; cli={cli}")
    return cli


async def _install_onionhop_async(
    runtime_dir: str,
    tag: str = "",
    asset_url: str = "",
    progress: Optional[Callable[[str, int, Optional[int], str], None]] = None,
) -> Dict[str, Any]:
    """Async OnionHopCLI installer: all network I/O uses aiohttp (A1-A9, C1)."""

    def emit(phase: str, received: int = 0, total: Optional[int] = None, message: str = "") -> None:
        if progress is not None:
            try:
                progress(phase, received, total, message)
            except Exception as e:
                _log_error(f"CLI install: progress callback failed: {e}")

    def fail(message: str, **extra: Any) -> Dict[str, Any]:
        emit("error", 0, None, message)
        _log_error(f"CLI install failed: {message}")
        return {"ok": False, "error": message, **extra}

    emit("metadata", 0, None, "Получение информации о релизе / release info…")
    target_dir = os.path.join(runtime_dir, "onionhop-cli")
    try:
        os.makedirs(target_dir, exist_ok=True)
    except Exception as e:
        return fail(f"Не удалось создать папку {target_dir}: {e}")
    arch = _detect_arch()
    want = f"linux-{arch}.tar.gz"
    used_fallback = False
    meta_error = ""

    if asset_url or tag:
        release: Dict[str, Any] = {"tag_name": tag, "assets": []}
    else:
        try:
            release = await _resolve_latest_release_async()
        except Exception as e:
            meta_error = str(e)
            used_fallback = True
            tag = ONIONHOP_FALLBACK_TAG
            _log_error(f"CLI install: release metadata unavailable ({meta_error}); fallback tag={tag}")
            emit("metadata", 0, None, f"GitHub API недоступен; пробуем запасной тег {tag}")
            release = {"tag_name": tag, "assets": []}

    assets = release.get("assets") or []
    asset = None
    if not asset_url:
        for a in assets:
            if str(a.get("name") or "").startswith("OnionHopCLI") and str(a.get("name") or "").endswith(want):
                asset = a
                break
        if asset is None:
            for a in assets:
                name = str(a.get("name") or "").lower()
                if "onionhopcli" in name and f"linux-{arch}" in name and name.endswith(".tar.gz"):
                    asset = a
                    break

    tag = str(tag or release.get("tag_name") or "")
    version = tag.lstrip("vV")
    if asset_url:
        url = asset_url.strip()
        asset_name = os.path.basename(url.split("?", 1)[0]) or f"OnionHopCLI-linux-{arch}.tar.gz"
    elif asset:
        asset_name = str(asset.get("name") or f"OnionHopCLI-{version}-{want}")
        url = str(
            asset.get("browser_download_url")
            or f"https://github.com/center2055/OnionHop/releases/download/{tag}/{asset_name}"
        )
    else:
        if not version:
            return fail(
                "Не удалось получить информацию о релизе и не задан запасной тег. "
                "Укажите тег (например v3.12) или прямую ссылку на .tar.gz в поле ниже.",
                assets=[str(a.get("name") or "") for a in assets],
            )
        # Valid GitHub form: /releases/download/<TAG>/<NAME> (never /download/latest/).
        asset_name = f"OnionHopCLI-{version}-{want}"
        url = f"https://github.com/center2055/OnionHop/releases/download/{tag}/{asset_name}"
    try:
        expected_size = int(asset.get("size")) if asset and asset.get("size") else None
    except Exception:
        expected_size = None
    _log(f"CLI install: resolved asset={asset_name}; url={_safe_url(url)}; expected_size={expected_size}")

    # SHA-256 from the release's .sha256.txt asset (actual bytes are hashed below).
    checksum_url = ""
    for a in assets:
        if (a.get("name") or "") == asset_name + ".sha256.txt":
            checksum_url = str(a.get("browser_download_url") or "")
            break
    if not checksum_url and url.endswith(".tar.gz"):
        checksum_url = url + ".sha256.txt"   # e.g. .../OnionHopCLI-3.12-linux-x64.tar.gz.sha256.txt
    expected_sha = None
    if checksum_url:
        emit("verify", 0, None, "Проверка SHA-256…")
        try:
            raw, _ = await fetch_bytes_async(mirror_urls(checksum_url), 15.0, "SHA256")
            candidate = re.split(r"\s+", raw.decode("utf-8", errors="replace").strip())[0].lower()
            if re.fullmatch(r"[0-9a-f]{64}", candidate):
                expected_sha = candidate
                _log(f"CLI install: expected SHA-256={expected_sha} (from {checksum_url})")
        except Exception as e:
            _log_error(f"CLI install: SHA-256 file unavailable ({checksum_url}): {e}")

    errors: List[str] = []
    data: Optional[bytes] = None
    used = None
    mirrors = mirror_urls(url)
    for index, mirror_url in enumerate(mirrors):
        host = _host_of(mirror_url)
        label = f"Загрузка через {host} ({index + 1}/{len(mirrors)})"
        emit("download", 0, None, label)

        def on_chunk(done: int, total: Optional[int], _label: str = label) -> None:
            emit("download", done, total, _label)

        try:
            blob, used = await fetch_bytes_async(
                [mirror_url], 180.0, "OnionHop CLI", on_chunk, expected_size=expected_size
            )
            if expected_sha:
                actual = await asyncio.to_thread(lambda b=blob: hashlib.sha256(b).hexdigest())
                if actual != expected_sha:
                    # A7: both hashes are always logged, never just a short prefix.
                    _log_error(
                        f"CLI install: SHA-256 MISMATCH asset={asset_name} url={_safe_url(used)} "
                        f"expected={expected_sha} actual={actual}"
                    )
                    raise RuntimeError(f"SHA-256 не совпал: expected={expected_sha}, actual={actual}")
                _log(f"CLI install: SHA-256 OK ({actual}) via {_safe_url(used)}")
            data = blob
            break
        except Exception as e:
            errors.append(f"{host}: {e}")
            _log_error(f"CLI install: download via {mirror_url} failed: {type(e).__name__}: {e}")

    if data is None:
        hint = " Проверьте тег/ссылку: expected asset " + asset_name if (used_fallback or asset_url or tag) else ""
        return fail(
            "Не удалось скачать OnionHop CLI ни с одного зеркала: " + "; ".join(errors) + hint,
            asset=asset_name,
            sha256=expected_sha,
            tag=tag,
        )

    emit("extract", 0, None, "Распаковка OnionHop CLI…")
    try:
        cli = await asyncio.to_thread(_finalize_onionhop_cli, data, target_dir, asset_name, arch)
    except Exception as e:
        return fail(f"Распаковка не удалась: {e}", asset=asset_name)

    emit("done", 1, 1, "OnionHop CLI установлен")
    return {
        "ok": True,
        "cli_path": cli,
        "version": tag,
        "asset": asset_name,
        "via": _host_of(str(used or "")),
        "sha256": expected_sha,
        "fallback_tag": tag if used_fallback else None,
        "metadata_error": meta_error if used_fallback else None,
    }


# ---------------------------------------------------------------------------
# OnionDeck self-update helpers
# ---------------------------------------------------------------------------


def _version_key(value: Any) -> Tuple[int, int, int]:
    """Turn 'v1.2.3', '1.2.3-beta' or '1.2' into a comparable tuple."""
    m = re.search(r"(\d+)(?:\.(\d+))?(?:\.(\d+))?", str(value or ""))
    if not m:
        return (0, 0, 0)
    return (int(m.group(1)), int(m.group(2) or 0), int(m.group(3) or 0))


def _plugin_version() -> str:
    try:
        value = getattr(decky, "DECKY_PLUGIN_VERSION", "")
        if value:
            return str(value)
    except Exception as e:
        _log_error(f"could not read DECKY_PLUGIN_VERSION: {e}")
    try:
        with open(os.path.join(str(decky.DECKY_PLUGIN_DIR), "package.json"), "r", encoding="utf-8") as f:
            return str(json.load(f).get("version") or "0.0.0")
    except Exception:
        return "0.0.0"


def _release_from_api(data: Dict[str, Any]) -> Dict[str, Any]:
    tag = str(data.get("tag_name") or "")
    assets = data.get("assets") or []
    asset_url = ""
    asset_size = None
    for asset in assets:
        if (asset.get("name") or "") == UPDATE_ASSET_NAME:
            asset_url = str(asset.get("browser_download_url") or "")
            try:
                asset_size = int(asset.get("size")) if asset.get("size") else None
            except Exception:
                asset_size = None
            break
    if not asset_url:
        for asset in assets:
            name = str(asset.get("name") or "")
            if name.lower().endswith(".zip") and "oniondeck" in name.lower():
                asset_url = str(asset.get("browser_download_url") or "")
                try:
                    asset_size = int(asset.get("size")) if asset.get("size") else None
                except Exception:
                    asset_size = None
                break
    if not asset_url and tag:
        asset_url = f"https://github.com/{PLUGIN_GITHUB_REPO}/releases/download/{tag}/{UPDATE_ASSET_NAME}"
    return {
        "tag": tag,
        "html_url": str(data.get("html_url") or f"https://github.com/{PLUGIN_GITHUB_REPO}/releases/tag/{tag}"),
        "notes": str(data.get("body") or ""),
        "published_at": data.get("published_at"),
        "asset_url": asset_url,
        "asset_size": asset_size,
        "source": "api.github.com",
    }


async def _latest_plugin_release_async() -> Dict[str, Any]:
    """Async releases/latest lookup with User-Agent, rate-limit logging and fallback."""
    errors: List[str] = []
    try:
        data, used = await fetch_json_async(
            mirror_urls(UPDATE_API_LATEST), 20.0, "OnionDeck release API"
        )
        if data.get("tag_name"):
            release = _release_from_api(data)
            release["source"] = f"api:{_host_of(used)}"
            _log(f"OnionDeck release metadata via {used}: tag={data['tag_name']}")
            return release
    except Exception as e:
        _log_error(f"OnionDeck release API failed (403/rate limit possible): {type(e).__name__}: {e}")
        errors.append(f"api:{e}")

    for url in mirror_urls(UPDATE_RELEASES_LATEST):
        try:
            body, final = await fetch_text_async(
                [url], 20.0, "OnionDeck releases page", 512 * 1024
            )
            match = re.search(r"/releases/tag/([^/?#\"'<> ]+)", final)
            if not match:
                match = re.search(r"/releases/tag/([^/?#\"'<> ]+)", body)
            if match:
                tag = match.group(1)
                _log(f"OnionDeck release tag via {url}: {tag}")
                return {
                    "tag": tag,
                    "html_url": f"https://github.com/{PLUGIN_GITHUB_REPO}/releases/tag/{tag}",
                    "notes": "",
                    "published_at": None,
                    "asset_url": f"https://github.com/{PLUGIN_GITHUB_REPO}/releases/download/{tag}/{UPDATE_ASSET_NAME}",
                    "asset_size": None,
                    "source": _host_of(url),
                }
        except Exception as e:
            _log_error(f"OnionDeck release page failed via {url}: {type(e).__name__}: {e}")
            errors.append(f"{_host_of(url)}:{e}")
    raise RuntimeError("could not reach GitHub releases (" + ", ".join(errors) + ")")


def _validate_plugin_zip(data: bytes, expected_version: str = "") -> Tuple[str, Dict[str, Any]]:
    """Reject anything that is not a safe, single-folder OnionDeck plugin ZIP."""
    # PK magic first: GitHub/mirror error pages and HTML bodies are not ZIPs even
    # when they happen to be a few hundred bytes.  Check the header before size.
    if data[:2] != b"PK":
        raise RuntimeError(
            f"update archive is not a ZIP (missing PK header, got {len(data)} bytes)"
        )
    if len(data) < 512:
        # 512 B floor: a real plugin ZIP with plugin.json/main.py is far larger.
        raise RuntimeError("update archive is suspiciously small for a plugin ZIP")
    if len(data) > 80 * 1024 * 1024:
        raise RuntimeError("update archive is too large")
    try:
        archive = zipfile.ZipFile(io.BytesIO(data))
    except Exception as e:
        raise RuntimeError(f"update archive is not a valid ZIP: {e}")

    with archive:
        infos = archive.infolist()
        if not infos:
            raise RuntimeError("update archive is empty")
        total = sum(max(0, info.file_size) for info in infos)
        if total > 200 * 1024 * 1024:
            raise RuntimeError("update archive expands to more than 200 MB")

        tops = set()
        for info in infos:
            name = info.filename.replace("\\", "/")
            if name.startswith("/") or name == ".." or name.startswith("../") or "/../" in name:
                raise RuntimeError(f"unsafe path in update archive: {name}")
            mode = (info.external_attr >> 16) & 0o170000
            if mode == 0o120000:
                raise RuntimeError(f"symlink in update archive is not allowed: {name}")
            if name.strip("/"):
                tops.add(name.split("/", 1)[0])
        if len(tops) != 1:
            raise RuntimeError(
                "update archive must contain exactly one top-level folder, found: "
                + ", ".join(sorted(tops)[:5])
            )
        top = tops.pop()
        if top in ("", ".", ".."):
            raise RuntimeError("invalid top-level folder in update archive")

        names = set(archive.namelist())
        manifest_name = f"{top}/plugin.json"
        if manifest_name not in names:
            raise RuntimeError("update archive is missing plugin.json")
        try:
            manifest = json.loads(archive.read(manifest_name).decode("utf-8"))
        except Exception as e:
            raise RuntimeError(f"update archive has an invalid plugin.json: {e}")
        if not isinstance(manifest, dict) or manifest.get("name") != PLUGIN_NAME:
            raise RuntimeError("update archive is for a different plugin")
        if f"{top}/main.py" not in names:
            raise RuntimeError("update archive is missing main.py")

        package_version = ""
        package_name = f"{top}/package.json"
        if package_name in names:
            try:
                package = json.loads(archive.read(package_name).decode("utf-8"))
                package_version = str(package.get("version") or "")
            except Exception:
                package_version = ""
        if expected_version and package_version:
            if _version_key(package_version) != _version_key(expected_version):
                raise RuntimeError(
                    f"update archive version {package_version} does not match release {expected_version}"
                )
        manifest["_package_version"] = package_version
        return top, manifest


def _extract_plugin_zip(data: bytes, destination: str, top: str) -> str:
    os.makedirs(destination, exist_ok=True)
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        archive.extractall(destination)
    return os.path.join(destination, top)


def _write_update_script(
    plugin_dir: str, staged_root: str, update_dir: str, version: str
) -> Tuple[str, str, str]:
    """Write a detached shell script that swaps the plugin and restarts Decky."""
    backup_dir = os.path.join(update_dir, "backup")
    log_path = os.path.join(update_dir, "update.log")
    script_path = os.path.join(update_dir, "apply-update.sh")
    q = shlex.quote
    script = f"""#!/bin/sh
set -eu
exec >>{q(log_path)} 2>&1
echo "=== OnionDeck update {version} $(date -u +%Y-%m-%dT%H:%M:%SZ) ==="
sleep 3
PLUGIN_DIR={q(plugin_dir)}
STAGED={q(staged_root)}
BACKUP={q(backup_dir)}
case "$PLUGIN_DIR" in
  */plugins/*) ;;
  *) echo "refusing: unexpected plugin dir $PLUGIN_DIR"; exit 1 ;;
esac
[ -f "$PLUGIN_DIR/plugin.json" ] || {{ echo "refusing: $PLUGIN_DIR/plugin.json missing"; exit 1; }}
[ -f "$STAGED/plugin.json" ] || {{ echo "refusing: $STAGED/plugin.json missing"; exit 1; }}
OLD="$BACKUP.old"
rm -rf "$BACKUP" "$OLD"
echo "backing up to $BACKUP"
cp -a "$PLUGIN_DIR" "$BACKUP"
echo "replacing $PLUGIN_DIR (atomic rename, rollback available)"
if ! mv "$PLUGIN_DIR" "$OLD"; then
  echo "could not move old plugin aside; nothing changed"
  exit 1
fi
if ! mv "$STAGED" "$PLUGIN_DIR"; then
  echo "move failed; rolling back"
  mv "$OLD" "$PLUGIN_DIR" || cp -a "$BACKUP" "$PLUGIN_DIR" || true
  exit 1
fi
rm -rf "$OLD"
# --reference must point at a *file* (it reads that file's uid/gid), not a dir.
if [ -f "$BACKUP/plugin.json" ]; then
  chown -R --reference="$BACKUP/plugin.json" "$PLUGIN_DIR" 2>/dev/null || true
fi
# Preserve the original directory mode rather than forcing 755 on everything.
chmod 755 "$PLUGIN_DIR" 2>/dev/null || true
echo "update applied; restarting Decky Loader"
systemctl --no-block restart plugin_loader.service 2>/dev/null || \\
  systemctl --no-block restart plugin_loader 2>/dev/null || \\
  echo "could not restart plugin_loader.service automatically; reboot to finish"
echo "done"
"""
    with open(script_path, "w", encoding="utf-8") as f:
        f.write(script)
    os.chmod(script_path, 0o700)
    return script_path, log_path, backup_dir


def _schedule_update(
    plugin_dir: str, staged_root: str, update_dir: str, version: str
) -> Dict[str, Any]:
    script_path, log_path, backup_dir = _write_update_script(
        plugin_dir, staged_root, update_dir, version
    )
    log = None
    try:
        log = open(log_path, "ab", buffering=0)
        stdout = log
    except Exception:
        stdout = subprocess.DEVNULL
    try:
        proc = subprocess.Popen(
            ["sh", script_path],
            stdin=subprocess.DEVNULL,
            stdout=stdout,
            stderr=stdout,
            start_new_session=True,
            close_fds=True,
            cwd=update_dir,
        )
    finally:
        if log is not None:
            log.close()
    return {
        "script": script_path,
        "log": log_path,
        "backup": backup_dir,
        "pid": proc.pid,
    }


# ---------------------------------------------------------------------------
# Decky plugin
# ---------------------------------------------------------------------------


class Plugin:
    def __init__(self) -> None:
        self.manager = OnionHopManager()
        self._settings: Dict[str, Any] = dict(DEFAULT_SETTINGS)
        self._poll_task: Optional[asyncio.Task] = None
        self._stopping = False
        self.loop: Optional[asyncio.AbstractEventLoop] = None
        self._sudo_password: Optional[str] = None   # memory only, never persisted or logged
        self._last_error: Optional[Dict[str, Any]] = None
        self._update_in_progress = False
        self._install_progress: Dict[str, Any] = {
            "phase": "idle",
            "received": 0,
            "total": None,
            "message": "",
            "updated_at": 0,
        }
        self._last_progress_emit = 0.0

    # ---- settings persistence --------------------------------------------

    def _settings_file(self) -> str:
        return os.path.join(self.manager.settings_dir(), "settings.json")

    def _load_settings(self) -> Dict[str, Any]:
        data = dict(DEFAULT_SETTINGS)
        try:
            with open(self._settings_file(), "r", encoding="utf-8") as f:
                saved = json.load(f)
            if isinstance(saved, dict):
                data.update(saved)
        except Exception as e:
            _log_error(f"could not load settings file: {e}")
        return data

    def _save_settings(self) -> None:
        try:
            tmp = self._settings_file() + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(self._settings, f, indent=2, sort_keys=True)
            os.replace(tmp, self._settings_file())
        except Exception as e:
            _log(f"could not save settings: {e}")

    # ---- lifecycle --------------------------------------------------------

    async def _main(self) -> None:
        try:
            self._settings = self._load_settings()
            self.loop = asyncio.get_running_loop()
            _log(
                f"{PLUGIN_NAME} {_plugin_version()} loaded; python={platform.python_version()}; "
                f"runtime={self.manager.runtime_dir()}"
            )
            self._poll_task = asyncio.create_task(self._poll_loop())
            await self._emit_status(await self.manager.refresh_status(self._settings, poll_cli=False))
        except Exception as e:
            _log(f"{PLUGIN_NAME} _main failed: {e}\n{traceback.format_exc()}")
            raise

    async def _unload(self) -> None:
        self._stopping = True
        if self._poll_task:
            self._poll_task.cancel()
            try:
                await self._poll_task
            except asyncio.CancelledError:
                pass
            except Exception as e:
                _log_error(f"poll task shutdown failed: {e}")
        await self.manager.stop_cli()
        _log(f"{PLUGIN_NAME} unloaded")

    async def _uninstall(self) -> None:
        await self._unload()

    async def _migration(self) -> None:
        pass

    # ---- status polling ---------------------------------------------------

    async def _poll_loop(self) -> None:
        while not self._stopping:
            try:
                await asyncio.sleep(POLL_INTERVAL_SECONDS)
                if self._stopping:
                    break
                status = await self.manager.refresh_status(self._settings, poll_cli=self.manager.is_running())
                await self._emit_status(status)
            except asyncio.CancelledError:
                raise
            except Exception as e:
                _log(f"poll error: {e}")

    async def _emit_status(self, status: Dict[str, Any]) -> None:
        try:
            await decky.emit(STATUS_EVENT, status)
        except Exception as e:
            _log_error(f"status emit failed: {e}")

    # ---- long-operation progress -----------------------------------------

    def _set_progress(
        self,
        phase: str,
        received: int = 0,
        total: Optional[int] = None,
        message: str = "",
    ) -> None:
        """Thread-safe progress sink; throttled and emitted to the frontend."""
        previous = self._install_progress.get("phase")
        now = time.monotonic()
        final_chunk = total is not None and received >= total
        if previous == phase and phase == "download" and not final_chunk \
                and now - self._last_progress_emit < 0.4:
            # Still update the numbers, but don't flood the WebSocket mid-stream.
            # The final 100% frame always falls through and gets emitted.
            self._install_progress["received"] = int(received)
            self._install_progress["total"] = total or None
            self._install_progress["message"] = message
            return
        self._install_progress = {
            "phase": phase,
            "received": int(received),
            "total": total or None,
            "message": message,
            "updated_at": time.time(),
        }
        self._last_progress_emit = now
        if self.loop is not None:
            try:
                asyncio.run_coroutine_threadsafe(self._emit_progress(), self.loop)
            except Exception as e:
                _log_error(f"progress emit scheduling failed: {e}")

    def _reset_progress(self, phase: str = "metadata", message: str = "") -> None:
        self._install_progress = {
            "phase": phase,
            "received": 0,
            "total": None,
            "message": message,
            "updated_at": time.time(),
        }
        self._last_progress_emit = 0.0
        if self.loop is not None:
            try:
                asyncio.run_coroutine_threadsafe(self._emit_progress(), self.loop)
            except Exception as e:
                _log_error(f"progress emit scheduling failed: {e}")

    async def _emit_progress(self) -> None:
        try:
            await decky.emit(INSTALL_PROGRESS_EVENT, dict(self._install_progress))
        except Exception as e:
            _log_error(f"progress emit failed: {e}")

    async def get_install_progress(self) -> Dict[str, Any]:
        return dict(self._install_progress)

    # ---- helpers ----------------------------------------------------------

    async def _ensure_cli_started(self) -> None:
        if self.manager.is_running():
            return
        cli = self.manager.find_cli(str(_safe(self._settings, "cli_path", "")))
        if not cli:
            raise OnionDeckError(
                "OnionHop CLI (OnionHopV3.Cli) не найден. Нажмите «Установить OnionHop CLI» "
                "или укажите путь в разделе «Программа OnionHop». / OnionHop CLI was not found: "
                "use 'Install OnionHop CLI' or set its path.",
                code="cli_not_found",
                hint="install_onionhop",
            )
        mode = str(_safe(self._settings, "mode", "proxy")).lower()
        try:
            await self.manager.start_cli(
                cli,
                sudo_password=self._sudo_password if mode == "tun" else None,
                run_as_user=getattr(decky, "DECKY_USER", None),
            )
        except Exception as e:
            await self.manager.stop_cli()
            tail = "\n".join(list(self.manager.output)[-10:])
            detail = f": {e}" + (f"\n{tail}" if tail else "")
            raise OnionDeckError(
                "Не удалось запустить OnionHop CLI / could not start OnionHop CLI" + detail,
                code="cli_start_failed",
            ) from e

    def _onionhop_settings_file(self) -> str:
        config = os.path.join(self.manager.runtime_dir(), "onionhop", "config", "OnionHop")
        return os.path.join(config, "settings.json")

    def _vpn_bridges_file(self) -> str:
        return os.path.join(self.manager.settings_dir(), "vpn_russia_bridges.txt")

    def _update_cache_file(self) -> str:
        return os.path.join(self.manager.settings_dir(), "update_check_cache.json")

    def _load_update_cache(self) -> Dict[str, Any]:
        try:
            with open(self._update_cache_file(), "r", encoding="utf-8") as f:
                data = json.load(f)
            return data if isinstance(data, dict) else {}
        except FileNotFoundError:
            return {}
        except Exception as e:
            _log_error(f"update cache read failed ({self._update_cache_file()}): {e}")
            return {}

    def _save_update_cache(self, release: Dict[str, Any]) -> None:
        data = {"checked_at": time.time(), "release": release}
        try:
            update_json_file(self._update_cache_file(), data)
        except Exception as e:
            _log_error(f"update cache write failed ({self._update_cache_file()}): {e}")

    def _apply_bridge_source_to_onionhop(self, source: str) -> Dict[str, Any]:
        """Write the selected bridge list into OnionHop's own settings.json."""
        source = str(source or "auto").strip().lower()
        bridges = ""
        if source in CUSTOM_SOURCES:
            if source == VPN_RUSSIA_SOURCE or source == "vpn_russia" or source == "vpnrussia":
                try:
                    with open(self._vpn_bridges_file(), "r", encoding="utf-8") as f:
                        bridges = "\n".join(parse_bridge_lines(f.read()))
                except Exception:
                    bridges = ""
            else:
                bridges = "\n".join(parse_bridge_lines(str(_safe(self._settings, "custom_bridges", ""))))
        path = self._onionhop_settings_file()
        patch: Dict[str, Any] = {
            "BridgeSourceMode": "Custom list" if source in CUSTOM_SOURCES else ("Auto" if source == "auto" else source.title()),
            "CustomBridgeSourceMigrated": True,
            "UseTorBridges": True if source in CUSTOM_SOURCES else bool(_safe(self._settings, "bridges", False)),
            "UseCensoredMode": True if source in CUSTOM_SOURCES else bool(_safe(self._settings, "bridges", False)),
        }
        if source in CUSTOM_SOURCES:
            patch["CustomBridges"] = bridges
        update_json_file(path, patch)
        return {"source": source, "path": path, "bridges": len(parse_bridge_lines(bridges))}

    def _merged(self, overrides: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        merged = dict(self._settings)
        if overrides:
            merged.update(overrides)
        return merged

    # ---- public API (callable from the frontend) -------------------------

    async def get_status(self) -> Dict[str, Any]:
        if self.manager.status:
            return self.manager.status
        return await self.manager.refresh_status(self._settings, poll_cli=False)

    async def get_settings(self) -> Dict[str, Any]:
        return dict(self._settings)

    async def update_settings(self, patch: Dict[str, Any]) -> Dict[str, Any]:
        if isinstance(patch, dict):
            for k, v in patch.items():
                self._settings[k] = v
            self._save_settings()
        return dict(self._settings)

    async def set_setting(self, key: str, value: Any) -> Dict[str, Any]:
        self._settings[key] = value
        self._save_settings()
        return dict(self._settings)

    async def get_onionhop_info(self) -> Dict[str, Any]:
        configured = str(_safe(self._settings, "cli_path", ""))
        cli = self.manager.find_cli(configured)
        info: Dict[str, Any] = {
            "plugin": PLUGIN_NAME,
            "plugin_version": _plugin_version(),
            "python_version": platform.python_version(),
            "cli_found": bool(cli),
            "cli_path": cli,
            "configured_path": configured,
            "cli_running": self.manager.is_running(),
            "onionhop_data_dir": self.manager.tor_data_dir(),
            "runtime_dir": self.manager.runtime_dir(),
            "settings_dir": self.manager.settings_dir(),
            "arch": _detect_arch(),
            "user": getattr(decky, "USER", None),
            "user_home": self.manager.user_home(),
        }
        if self.manager.is_running():
            info["cli_version"] = await self.manager.version()
        return info

    async def detect_cli(self) -> Dict[str, Any]:
        configured = str(_safe(self._settings, "cli_path", ""))
        cli = self.manager.find_cli(configured)
        return {"cli_found": bool(cli), "cli_path": cli}

    async def set_cli_path(self, path: str) -> Dict[str, Any]:
        self._settings["cli_path"] = path or ""
        self._save_settings()
        return await self.detect_cli()

    async def browse_folders(self, path: str = "") -> Dict[str, Any]:
        """List directory contents for the folder-browser UI."""
        if not path:
            path = os.path.expanduser("~")
        path = os.path.abspath(path)
        if not os.path.isdir(path):
            return {"ok": False, "error": "not a directory", "path": path}
        try:
            try:
                items = os.listdir(path)
            except PermissionError:
                return {"ok": False, "error": "permission denied", "path": path}
            entries: List[Dict[str, Any]] = []
            for name in sorted(items, key=str.lower):
                full = os.path.join(path, name)
                try:
                    entries.append({"name": name, "path": full, "is_dir": os.path.isdir(full)})
                except Exception:
                    continue
            entries.sort(key=lambda e: (not e["is_dir"], e["name"].lower()))
            parent = os.path.dirname(path)
            return {
                "ok": True,
                "path": path,
                "parent": parent if parent != path else None,
                "entries": entries[:200],
            }
        except Exception as e:
            return {"ok": False, "error": str(e), "path": path}

    # ---- sudo / TUN password ---------------------------------------------

    async def get_sudo_status(self) -> Dict[str, Any]:
        is_root = bool(hasattr(os, "geteuid") and os.geteuid() == 0)
        return {
            "is_root": is_root,
            "ready": is_root or bool(self._sudo_password),
            "mode": str(_safe(self._settings, "mode", "proxy")),
        }

    async def set_sudo_password(self, password: str) -> Dict[str, Any]:
        """Keep the password in memory only. Validate with `sudo -S -v` if not root."""
        self._sudo_password = password or None
        is_root = bool(hasattr(os, "geteuid") and os.geteuid() == 0)
        if is_root:
            return {"ok": True, "is_root": True, "ready": True,
                    "note": "Decky backend already runs as root; no sudo needed, but the password was accepted."}
        if not self._sudo_password:
            self._sudo_password = None
            return {"ok": False, "is_root": False, "ready": False, "note": "пустой пароль"}
        ok = False
        note = ""
        try:
            proc = await asyncio.create_subprocess_exec(
                "sudo", "-S", "-v",
                stdin=asyncio.subprocess.PIPE,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.STDOUT,
            )
            assert proc.stdin
            proc.stdin.write((self._sudo_password + "\n").encode("utf-8"))
            await proc.stdin.drain()
            out, _ = await asyncio.wait_for(proc.communicate(), timeout=15)
            ok = proc.returncode == 0
            note = out.decode("utf-8", errors="replace").strip()[-200:] if not ok else ""
        except Exception as e:
            note = str(e)
        if not ok:
            self._sudo_password = None
        return {"ok": ok, "is_root": False, "ready": ok, "note": note}

    async def clear_sudo_password(self) -> Dict[str, Any]:
        self._sudo_password = None
        return {"ok": True}

    # ---- bridge lists ------------------------------------------------------

    async def get_bridges_info(self) -> Dict[str, Any]:
        source = str(_safe(self._settings, "bridge_source", "auto"))
        vpn = ""
        try:
            with open(self._vpn_bridges_file(), "r", encoding="utf-8") as f:
                vpn = f.read()
        except Exception as e:
            _log_error(f"could not read VPN RUSSIA cache: {e}")
        vpn_lines = parse_bridge_lines(vpn)
        custom_lines = parse_bridge_lines(str(_safe(self._settings, "custom_bridges", "")))
        return {
            "source": source,
            "vpn_russia_count": len(vpn_lines),
            "vpn_russia_updated_at": _safe(self._settings, "vpn_russia_updated_at", 0),
            "vpn_russia_preview": vpn_lines[:3],
            "custom_count": len(custom_lines),
            "custom_preview": custom_lines[:3],
            "onionhop_settings_path": self._onionhop_settings_file(),
        }

    async def set_bridge_source(self, source: str) -> Dict[str, Any]:
        source = str(source or "auto").strip().lower()
        if source not in BRIDGE_SOURCES:
            source = "auto"
        self._settings["bridge_source"] = source
        self._save_settings()
        if source == VPN_RUSSIA_SOURCE:
            try:
                with open(self._vpn_bridges_file(), "r", encoding="utf-8") as f:
                    cached = parse_bridge_lines(f.read())
            except Exception:
                cached = []
            if not cached:
                fetched = await self.update_vpn_russia_bridges()
                if not fetched.get("ok"):
                    return {"ok": False, "source": source,
                            "error": f"VPN RUSSIA список не загружен: {fetched.get('error')}"}
        result = self._apply_bridge_source_to_onionhop(source)
        result.update(await self.get_bridges_info())
        return result

    async def update_vpn_russia_bridges(self) -> Dict[str, Any]:
        """Fetch igareck/vpn-configs-for-russia TOR-BRIDGES via mirrors and cache it."""
        try:
            data, used = await fetch_bytes_async(
                mirror_urls(VPN_RUSSIA_RAW), 25.0, "VPN RUSSIA bridges"
            )
        except Exception as e:
            _log_error(f"VPN RUSSIA raw fetch failed: {e}; trying contents API")
            # fallback: GitHub contents API (base64) through the same mirrors
            blob, used = await fetch_bytes_async(
                mirror_urls(VPN_RUSSIA_API), 25.0, "VPN RUSSIA bridges API"
            )
            payload = json.loads(blob.decode("utf-8", errors="replace"))
            data = base64.b64decode(payload.get("content", ""))
            if payload.get("encoding") != "base64" and not data:
                return {"ok": False, "error": "неожиданный формат ответа GitHub API"}
        lines = parse_bridge_lines(data.decode("utf-8", errors="replace"))
        if not lines:
            return {"ok": False, "error": "список мостов пуст или не распознан"}
        path = self._vpn_bridges_file()
        os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            f.write("\n".join(lines) + "\n")
        os.replace(tmp, path)
        self._settings["vpn_russia_updated_at"] = time.time()
        self._save_settings()
        if str(_safe(self._settings, "bridge_source", "auto")).lower() in CUSTOM_SOURCES:
            self._apply_bridge_source_to_onionhop(str(self._settings["bridge_source"]))
        return {"ok": True, "count": len(lines), "via": (used or "").split("/")[2] if used else None,
                "preview": lines[:3]}

    async def set_custom_bridges(self, text: str) -> Dict[str, Any]:
        lines = parse_bridge_lines(text or "")
        self._settings["custom_bridges"] = "\n".join(lines)
        self._save_settings()
        if str(_safe(self._settings, "bridge_source", "auto")).lower() in CUSTOM_SOURCES:
            self._apply_bridge_source_to_onionhop(str(self._settings["bridge_source"]))
        return {"ok": bool(lines), "count": len(lines), "preview": lines[:3]}

    async def connect(self, overrides: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        merged = self._merged(overrides)
        if overrides:
            for k in (
                "mode", "proxy_scope", "engine", "smart_connect", "bridges", "bridge_type",
                "bridge_source", "sni", "exit_country", "entry_country", "dns", "onion_dns_proxy",
                "snowflake_amp", "tun_core", "tun_stack", "lan", "lan_interface", "exit_fingerprint",
            ):
                if k in overrides:
                    self._settings[k] = overrides[k]
            self._save_settings()
        self._apply_bridge_source_to_onionhop(str(_safe(self._settings, "bridge_source", "auto")))
        await self._ensure_cli_started()
        result = await self.manager.connect(merged)
        await self._emit_status(await self.manager.refresh_status(self._settings))
        return result

    async def disconnect(self) -> Dict[str, Any]:
        if self.manager.is_running():
            await self.manager.disconnect()
        await self._emit_status(await self.manager.refresh_status(self._settings, poll_cli=False))
        return {"ok": True}

    async def restart(self) -> Dict[str, Any]:
        await self.disconnect()
        return await self.connect()

    async def new_identity(self) -> Dict[str, Any]:
        await self._ensure_cli_started()
        res = await self.manager.new_identity()
        await self._emit_status(await self.manager.refresh_status(self._settings))
        return res

    async def set_exit_country(self, cc: str) -> Dict[str, Any]:
        await self._ensure_cli_started()
        cc_n = _clean_cc(cc)
        self._settings["exit_country"] = cc_n
        self._save_settings()
        res = await self.manager.set_exit_country(cc_n)
        await self._emit_status(await self.manager.refresh_status(self._settings))
        return res

    async def set_system_proxy(self, enabled: bool) -> Dict[str, Any]:
        await self._ensure_cli_started()
        return await self.manager.set_system_proxy(_as_bool(enabled))

    async def set_mode(self, mode: str) -> Dict[str, Any]:
        mode = "tun" if str(mode).lower() == "tun" else "proxy"
        self._settings["mode"] = mode
        self._save_settings()
        return {"mode": mode, "note": "reconnect to apply"}

    async def set_engine(self, engine: str) -> Dict[str, Any]:
        e = str(engine).lower()
        self._settings["engine"] = e if e in ENGINES else "auto"
        self._save_settings()
        return {"engine": self._settings["engine"], "note": "reconnect to apply"}

    async def snowflake_start(self, capacity: int = 0) -> Dict[str, Any]:
        await self._ensure_cli_started()
        return await self.manager.snowflake_start(capacity)

    async def snowflake_stop(self) -> Dict[str, Any]:
        if self.manager.is_running():
            return await self.manager.snowflake_stop()
        return {"ok": False, "error": "CLI not running"}

    async def snowflake_status(self) -> Dict[str, Any]:
        if self.manager.is_running():
            return await self.manager.snowflake_status()
        return {"ok": True, "running": False}

    async def scan_bridges(self, bridge_type: str = "obfs4", count: int = 200) -> Dict[str, Any]:
        await self._ensure_cli_started()
        return await self.manager.scan_bridges(bridge_type, count)

    async def update_bridges(self) -> Dict[str, Any]:
        await self._ensure_cli_started()
        return await self.manager.update_bridges()

    async def ensure_deps(self) -> Dict[str, Any]:
        await self._ensure_cli_started()
        return await self.manager.ensure_deps()

    async def install_onionhop(self, tag: str = "", asset_url: str = "") -> Dict[str, Any]:
        self._reset_progress("metadata", "Preparing OnionHop CLI install…")
        res = await self.manager.install_onionhop(
            tag=tag, asset_url=asset_url, progress=self._set_progress
        )
        if res.get("ok") and res.get("cli_path"):
            self._settings["cli_path"] = res["cli_path"]
            self._save_settings()
            self._set_progress("deps", 0, None, "Installing Tor dependencies…")
            try:
                res["deps"] = await self.ensure_deps()
            except Exception as e:
                res["deps"] = {"ok": False, "error": str(e)}
            self._set_progress("done", 1, 1, "OnionHop CLI installed")
        elif not res.get("ok"):
            self._set_progress("error", 0, None, str(res.get("error") or "install failed"))
        return res

    # ---- self-update -------------------------------------------------------

    async def get_update_info(self) -> Dict[str, Any]:
        """B4: cached, at most one GitHub API check per 6 hours."""
        current = _plugin_version()
        cache = self._load_update_cache()
        now = time.time()
        cached_release = cache.get("release") if isinstance(cache.get("release"), dict) else None
        cached_at = float(cache.get("checked_at") or 0)
        from_cache = False
        stale = False

        if cached_release and now - cached_at < UPDATE_CACHE_TTL:
            release = cached_release
            from_cache = True
        else:
            try:
                release = await _latest_plugin_release_async()
                self._save_update_cache(release)
            except Exception as e:
                # On 403/rate limit (or full outage) a stale cache is still useful.
                if cached_release and now - cached_at < UPDATE_CACHE_STALE_TTL:
                    release = cached_release
                    from_cache = True
                    stale = True
                    _log_error(f"update check failed, using stale cache: {e}")
                else:
                    return {
                        "ok": False,
                        "code": "update_check_failed",
                        "error": str(e),
                        "current_version": current,
                        "checked_at": now,
                    }

        tag = str(release.get("tag") or "")
        latest = tag.lstrip("vV")
        # B3: semantic tuple comparison, never string comparison.
        current_key = _version_key(current)
        latest_key = _version_key(latest)
        available = latest_key > current_key and latest_key != (0, 0, 0)
        return {
            "ok": True,
            "current_version": current,
            "latest_version": latest,
            "latest_tag": tag,
            "update_available": available,
            "release_url": release.get("html_url"),
            "notes": (release.get("notes") or "")[:4000],
            "published_at": release.get("published_at"),
            "asset_url": release.get("asset_url"),
            "asset_size": release.get("asset_size"),
            "source": release.get("source"),
            "checked_at": cached_at if from_cache else now,
            "from_cache": from_cache,
            "cache_stale": stale,
        }

    async def install_update(self) -> Dict[str, Any]:
        """Download the release ZIP, validate it, then swap files and restart Decky."""
        if self._update_in_progress:
            return {
                "ok": False,
                "code": "update_in_progress",
                "error": "update already scheduled; wait for Decky to restart",
            }
        info = await self.get_update_info()
        if not info.get("ok"):
            return info
        if not info.get("update_available"):
            return {
                "ok": True,
                "updated": False,
                "current_version": info.get("current_version"),
                "latest_version": info.get("latest_version"),
            }
        asset_url = str(info.get("asset_url") or "")
        tag = str(info.get("latest_tag") or info.get("latest_version") or "")
        if not asset_url:
            return {
                "ok": False,
                "code": "update_no_asset",
                "error": f"no OnionDeck.zip asset in release {tag or '?'}",
            }

        self._update_in_progress = True
        self._reset_progress("update", "Downloading plugin update…")
        try:
            def update_download(done: int, total: Optional[int]) -> None:
                self._set_progress("update", done, total, "Downloading plugin update…")

            data, used = await fetch_bytes_async(
                mirror_urls(asset_url),
                180.0,
                "OnionDeck update",
                update_download,
                expected_size=info.get("asset_size"),
            )
            self._set_progress("verify", 0, None, "Checking update archive…")
            top, _manifest = await asyncio.to_thread(
                _validate_plugin_zip, data, str(info.get("latest_version") or "")
            )

            update_dir = os.path.join(self.manager.runtime_dir(), "update")
            os.makedirs(update_dir, exist_ok=True)
            tag_safe = re.sub(r"[^A-Za-z0-9._-]+", "_", tag) or "latest"
            zip_path = os.path.join(update_dir, f"OnionDeck-{tag_safe}.zip")
            tmp_zip = zip_path + ".tmp"
            with open(tmp_zip, "wb") as f:
                f.write(data)
            os.replace(tmp_zip, zip_path)

            stage_parent = os.path.join(update_dir, f"stage-{tag_safe}")
            await asyncio.to_thread(shutil.rmtree, stage_parent, True)
            await asyncio.to_thread(os.makedirs, stage_parent, True)
            self._set_progress("extract", 0, None, "Extracting update…")
            staged_root = await asyncio.to_thread(_extract_plugin_zip, data, stage_parent, top)

            # Refuse to install a broken backend: compile the new main.py first.
            self._set_progress("verify", 0, None, "Checking new backend…")
            compile_proc = await asyncio.create_subprocess_exec(
                sys.executable, "-m", "py_compile", os.path.join(staged_root, "main.py"),
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.STDOUT,
            )
            compile_out, _ = await asyncio.wait_for(compile_proc.communicate(), timeout=45)
            if compile_proc.returncode != 0:
                raise RuntimeError(
                    "new main.py failed to compile: "
                    + compile_out.decode("utf-8", errors="replace")[-1000:]
                )

            plugin_dir = os.path.realpath(str(decky.DECKY_PLUGIN_DIR or ""))
            if not plugin_dir or not os.path.isfile(os.path.join(plugin_dir, "plugin.json")):
                raise RuntimeError("could not locate the installed OnionDeck directory")
            if not os.access(plugin_dir, os.W_OK) or not os.access(os.path.dirname(plugin_dir), os.W_OK):
                _log_error(
                    f"update: permission denied for {plugin_dir} / {os.path.dirname(plugin_dir)}; "
                    "nothing was replaced"
                )
                raise OnionDeckError(
                    "Нет прав на замену файлов плагина. Установите ZIP вручную через Decky "
                    "или проверьте права /home/deck/homebrew/plugins/OnionDeck.",
                    code="update_permission_denied",
                )
            scheduled = await asyncio.to_thread(
                _schedule_update, plugin_dir, staged_root, update_dir, tag
            )
        except OnionDeckError as e:
            self._update_in_progress = False
            self._set_progress("error", 0, None, str(e))
            raise
        except Exception as e:
            self._update_in_progress = False
            self._set_progress("error", 0, None, str(e))
            raise OnionDeckError(
                "Не удалось установить обновление / could not install update: " + str(e),
                code="update_failed",
            ) from e

        self._set_progress("done", 1, 1, "Update installed; restarting Decky…")
        # If the loader restart fails, allow retry after a minute.
        try:
            asyncio.get_running_loop().call_later(
                60, setattr, self, "_update_in_progress", False
            )
        except Exception as e:
            _log_error(f"could not schedule loader restart: {e}")
        return {
            "ok": True,
            "updated": True,
            "version": info.get("latest_version"),
            "tag": tag,
            "restarting": True,
            "via": _host_of(str(used or "")) if used else None,
            "log": scheduled["log"],
            "backup": scheduled["backup"],
        }

    async def get_update_log(self) -> Dict[str, Any]:
        path = os.path.join(self.manager.runtime_dir(), "update", "update.log")
        try:
            with open(path, "r", encoding="utf-8", errors="replace") as f:
                f.seek(0, os.SEEK_END)
                f.seek(max(0, f.tell() - 12000))
                return {"ok": True, "log": f.read()}
        except FileNotFoundError:
            return {"ok": True, "log": ""}
        except Exception as e:
            return {"ok": False, "error": str(e)}

    async def get_diagnostics(self) -> Dict[str, Any]:
        """Everything needed to diagnose a backend failure, without passwords."""
        cli = self.manager.find_cli(str(_safe(self._settings, "cli_path", "")))
        dirs = {
            "plugin": str(getattr(decky, "DECKY_PLUGIN_DIR", "")),
            "settings": self.manager.settings_dir(),
            "runtime": self.manager.runtime_dir(),
            "tor_data": self.manager.tor_data_dir(),
            "onionhop_settings": self._onionhop_settings_file(),
        }
        writable = {}
        for key in ("settings", "runtime"):
            try:
                writable[key] = os.access(dirs[key], os.W_OK)
            except Exception:
                writable[key] = False
        try:
            settings = dict(self._settings)
            settings.pop("custom_bridges", None)
        except Exception:
            settings = {}
        return {
            "ok": True,
            "plugin": PLUGIN_NAME,
            "plugin_version": _plugin_version(),
            "python_version": platform.python_version(),
            "python_executable": sys.executable,
            "platform": platform.platform(),
            "machine": platform.machine(),
            "is_root": bool(hasattr(os, "geteuid") and os.geteuid() == 0),
            "user": str(getattr(decky, "DECKY_USER", "")),
            "user_home": self.manager.user_home(),
            "dirs": dirs,
            "writable": writable,
            "cli_found": bool(cli),
            "cli_path": cli,
            "cli_running": self.manager.is_running(),
            "cli_version": await self.manager.version() if self.manager.is_running() else None,
            "last_error": self._last_error,
            "settings": settings,
            "recent_logs": list(self.manager.logs)[-60:],
        }

    async def get_logs(self, limit: int = 200) -> List[str]:
        try:
            return list(self.manager.logs)[-max(1, int(limit or 200)):]
        except Exception as e:
            _log(f"get_logs failed: {e}")
            return [f"error: {e}"]

    async def clear_logs(self) -> Dict[str, Any]:
        self.manager.logs.clear()
        return {"ok": True}

    async def test_tor_connection(self) -> Dict[str, Any]:
        """Actively verify a working Tor circuit via SOCKS5 CONNECT + Tor control."""
        socks_open = await self.manager.socks5_check(self.manager.socks_port, timeout=2.0)
        connect_ok = await self.manager.socks5_connect_check(self.manager.socks_port) if socks_open else False
        tor = await self.manager.tor_info()
        return {
            "ok": bool(connect_ok),
            "socks_open": socks_open,
            "socks_connect": connect_ok,
            "tor_control_available": tor.get("tor_control_available"),
            "tor_bootstrap": tor.get("tor_bootstrap"),
            "tor_bootstrap_summary": tor.get("tor_bootstrap_summary"),
            "tor_version": tor.get("tor_version"),
        }

    # raw escape hatch: run any OnionHop CLI command verbatim
    async def run_cli_command(self, command: str, timeout: float = 60.0) -> Dict[str, Any]:
        await self._ensure_cli_started()
        before = len(self.manager.output)
        try:
            await self.manager._run_cli_command(command, timeout=float(timeout))
            ok = True
            err = None
        except Exception as e:
            ok = False
            err = str(e)
        return {"ok": ok, "error": err, "output": list(self.manager.output)[before:][-60:]}


def _install_safe_methods(cls: type) -> None:
    """Wrap every public coroutine so Decky never sees a raw exception."""
    for name, value in list(vars(cls).items()):
        if name.startswith("_") or name == "get_logs":
            continue
        if asyncio.iscoroutinefunction(value):
            setattr(cls, name, _safe_call(value))


_install_safe_methods(Plugin)
