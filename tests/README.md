# Hardware-free tests

```bash
cd .. && python3 tests/test_manager.py
```

Checks:

- `build_connect_args()` maps settings to the **exact OnionHop V3 CLI flags**
  (`--smart`, `--mode`, `--proxy-scope`, `--engine`, `--bridges`, `--bridge-type`,
  `--bridge-source`, `--sni`, `--exit`, `--entry`, `--dns`, `--onion-dns-proxy`,
  `--snowflake-amp`, `--tun-core`, `--tun-stack`, `--lan`, `--lan-interface`).
- The backend drives a **fake `OnionHopV3.Cli` REPL** (`fake_cli.py`) with the
  same prompt/format as OnionHop: start, `version`, `connect`, `newnym`,
  `exit-country`, `snowflake`, `scan`, `deps`, `disconnect`, clean stop.
- A **fake Tor control server** verifies cookie auth, `GETINFO version`,
  `status/bootstrap-phase` (`PROGRESS=`), `traffic/*`,
  `net/listeners/socks` and `SIGNAL NEWNYM`.
- Fake SOCKS5 servers verify greeting and `CONNECT` request framing.

`stub_decky.py` replaces the `decky` module (which only exists inside Decky
Loader). No Tor, .NET, Steam Deck or root privileges are involved.

These tests **cannot** replace a real OnionHop + Tor run on a Steam Deck; see
the "Not done / honest limits" section of the main README.
