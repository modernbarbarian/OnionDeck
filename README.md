# OnionDeck

**Репозиторий:** https://github.com/modernbarbarian/OnionDeck ·
**Готовый архив для установки:** https://github.com/modernbarbarian/OnionDeck/releases/download/v1.2.2/OnionDeck.zip
(или https://github.com/modernbarbarian/OnionDeck/releases/latest)

**Decky Loader plugin for Steam Deck** that lets you control **[OnionHop](https://github.com/center2055/OnionHop)** (route your traffic through **Tor**) from **Gaming Mode**, without switching to Desktop Mode.

OnionHop itself is a separate, GPL‑3.0, cross‑platform app by its own authors. OnionDeck does **not** bundle or reimplement Tor — it launches OnionHop's **headless CLI** (`OnionHopV3.Cli`, part of OnionHop V3) as a child process, sends it commands, and *independently verifies* what's really happening (SOCKS5 handshake, Tor control‑port bootstrap, traffic counters). Nothing is hidden.

> ⚠️ Tor usage can be illegal or restricted in some jurisdictions. OnionHop is provided "as‑is". You are responsible for complying with local laws. Routing a console/game through Tor also slows it down and can break online games / anti‑cheat. Use at your own risk.

---

## What you get in Gaming Mode

Панель **OnionDeck** в меню Decky (Quick Access → Decky). Интерфейс **двуязычный: русский / English** (переключатель вверху, по умолчанию русский; язык сохраняется).

- **Connect / Disconnect** to Tor; live status dot, connection state, current **Tor exit IP**.
- **New Identity** — request a fresh Tor circuit (`SIGNAL NEWNYM`). Works on **Classic** & **ArtiHop**; **Arti** has no NEWNYM (reconnect instead). 10‑second rate limit enforced by OnionHop.
- **Reconnect.**
- **Test Tor connection** — active SOCKS5 `CONNECT` + Tor control check.
- Truth readouts: Tor **SOCKS** `127.0.0.1:9050`, **HTTP**, Tor control available, **bootstrap %**, **traffic ↓/↑**, engine, mode.
- **Smart Connect** on/off.
- **Mode**: *Proxy* (без прав) или *TUN / VPN* (весь системный трафик; нужны права root/sudo). При выборе TUN и нажатии «Подключиться» открывается **окно ввода пароля sudo** (поле скрытого ввода). Пароль живёт **только в памяти**, не пишется в логи/настройки; после отключения плагина он теряется. Бэкенд Decky обычно уже root, поэтому на Steam Deck пароль фактически не требуется — диалог всё равно доступен и используется, если бэкенд запущен не от root.
- **Tor engine**: `auto` / `classic` (tor) / `arti` / `artihop` (fast 2‑hop; weaker anonymity; bridges ⇒ 3 hops).
- **Proxy scope** (Proxy mode): `local` (don't touch system proxy), `socks`, `system`. Plus a **system‑proxy** toggle when connected.
- **Bridges**: on/off; **type** `automatic/obfs4/snowflake/webtunnel/conjure/meek-azure/dnstt/vanilla/custom`; **список мостов**: `auto`, `online`, `collector`, `offline`, **VPN RUSSIA**, **CUSTOM LIST**; **SNI/fronts**; **Snowflake AMP**; **scan** + **update** bridges.
  - **VPN RUSSIA** — список `TOR_BRIDGES_TOP100.txt` из [igareck/vpn-configs-for-russia](https://github.com/igareck/vpn-configs-for-russia/tree/main/TOR-BRIDGES). Плагин скачивает его (с зеркалами), фильтрует строки мостов и кэширует в `vpn_russia_bridges.txt`; кнопка обновления принудительно тянет свежий список.
  - **CUSTOM LIST** — текстовое поле, куда пользователь вставляет свои bridge-строки (одна на строку); плагин фильтрует/дедуплицирует и сохраняет их.
  - Оба списка пишутся в `settings.json` OnionHop как **`Custom list` / `CustomBridges`**, а в `connect` подставляется `--bridge-source custom` и `--bridges on`.
- **Exit country** (live `exit-country`, `auto` or ISO cc), **entry country**, **pinned exit relay** (40‑hex), **DNS‑over‑Tor provider**, **full DNS‑over‑Tor**.
- **TUN** options: stack `gvisor/mixed/system`, core `sing-box/xray`. *(TUN needs root + sing‑box/Xray fetched by `deps`. On SteamOS, read‑only rootfs, firewall and SteamOS networking can interfere; Proxy mode is the safe default.)*
- **LAN sharing** of the SOCKS/HTTP proxy.
- **Volunteer as Snowflake proxy** (start/stop/status, capacity) — independent of your own connection.
- **Ensure Tor dependencies** (`deps`: fetch/verify Tor, pluggable transports, sing‑box…).
- **OnionHop program**: show/re‑detect `OnionHopV3.Cli`; set an explicit path; **Install / update OnionHop CLI** (official `OnionHopCLI-…linux-{x64,arm64}.tar.gz` into the plugin's data dir, then `deps`). **Зеркала загрузки:** GitHub API → `ghproxy.net` → `gh-proxy.com` → `ghfast.top` → `hub.gitmirror.com` → `github.moeyy.xyz`. Если прямой GitHub не отвечает/зависает, плагин перебирает зеркала с таймаутом; проверяет SHA‑256 из релиза, если он доступен. Если API недоступен, берётся тег со страницы `releases/latest`, а если и она недоступна — запасной тег `v3.12`. Можно вручную указать **тег релиза или прямую ссылку на `.tar.gz`** в поле рядом с кнопкой — метаданные GitHub тогда не запрашиваются вообще.
- **Прогресс прямо в кнопке** установки/обновления CLI (и обновления самого плагина): фаза, текущее зеркало, процент и объём (`x/120 MB`) + полоска прогресса; события `oniondeck_install_progress` приходят из бэкенда во время загрузки в фоновом потоке.
- **Plugin updates from GitHub releases**: *Check for updates* / *Install update* in the panel. Downloads `OnionDeck.zip` via the same mirrors, verifies its structure and version, compiles the new `main.py`, backs up the installed plugin, swaps files and restarts Decky Loader — all from Gaming Mode. A downloadable **update log** is viewable in the panel.
- **No more raw “Python Error” toasts**: backend methods catch exceptions and return `{ok: false, code, error}`; the UI shows a readable (RU/EN) message and keeps a traceback in the plugin log. The **Diagnostics** toggle shows Python/OS version, plugin paths, CLI detection, permissions, last error and recent logs — useful for bug reports.
- **Logs** view of OnionHop CLI output. A raw `run_cli_command` backend passthrough exists for anything not surfaced.
- **`proxy-scope local` by default** so OnionHop doesn't fight SteamOS's own networking; point Steam/browser at `127.0.0.1:9050`, or use TUN mode.

Settings persist in `<DECKY_PLUGIN_SETTINGS_DIR>/settings.json`. OnionHop runs **isolated** in a private sandbox under `<DECKY_PLUGIN_RUNTIME_DIR>/onionhop/` (`XDG_DATA_HOME`/`XDG_CONFIG_HOME`/`XDG_CACHE_HOME`), so it never collides with a GUI OnionHop or shares its Tor data; its own files live in `…/onionhop/data/OnionHop/` (`tor-data/`, `control_port.txt`, `control_auth_cookie`, `settings.json`, downloaded Tor/transports). The plugin **never reads or stores your Tor cookie** outside that sandbox.

---

## Requirements

- **Steam Deck (SteamOS 3.x)**, **Gaming Mode**.
- **[Decky Loader](https://decky.xyz/)** installed.
- **OnionHop V3 Linux CLI** on the Deck, one of:
  - `OnionHopCLI-<version>-linux-x64.tar.gz` from [OnionHop releases](https://github.com/center2055/OnionHop/releases/latest) (Steam Deck = `x86_64`; `linux-arm64` for ARM builds), extracted e.g. to `/home/deck/Applications/onionhop-cli/` or `/opt/onionhop/`, with **`OnionHopV3.Cli` executable**; **or**
  - let the plugin **Install / update OnionHop CLI** (needs network; downloads to `<DECKY_PLUGIN_RUNTIME_DIR>/onionhop-cli/`); **or**
  - point **OnionHopV3.Cli path** at the binary.
  - The OnionHop **GUI AppImage** alone is *not* enough — there's no remote‑control API; use the **CLI** package. (You can still install the GUI separately.)
- **Network access** for OnionHop to fetch Tor/transports (`deps`) and (optionally) bridges. `ca-certificates`, glibc ≥ 2.35 (SteamOS has it).
- **SteamOS notes**: in Gaming Mode there's no desktop proxy; apps that ignore system proxy need **TUN mode** (root; firewall may need `ufw`/`firewalld` allow on `OnionHop` interface) or per‑app SOCKS (`127.0.0.1:9050`, "proxy DNS when using SOCKS5" for `.onion`). Steam itself has proxy settings. OnionHop `tor-only` is **Windows‑only**; kill‑switch in OnionHop V3 isn't exposed by its CLI, so this plugin can't toggle it.

---

## Install OnionHop CLI on the Deck (Desktop Mode, once)

```bash
# Steam Deck (x86_64); pick the exact asset name from the releases page
cd ~/Applications || mkdir -p ~/Applications && cd ~/Applications
curl -L -o OnionHopCLI.tar.gz \
  https://github.com/center2055/OnionHop/releases/download/v3.12/OnionHopCLI-3.12-linux-x64.tar.gz   # check releases/latest for a newer version
mkdir -p onionhop-cli && tar -xzf OnionHopCLI.tar.gz -C onionhop-cli
chmod +x onionhop-cli/OnionHopV3.Cli
# fetch Tor + transports once:
~/Applications/onionhop-cli/OnionHopV3.Cli deps
```

…or just install **Decky** + this plugin and press **Install / update OnionHop CLI**.

---

## Build this plugin

```bash
cd Oniondeck-plugin
npm install
npm run build           # -> dist/index.js   (also: npm run typecheck)
python3 tests/test_manager.py      # hardware-free backend smoke tests (see tests/README.md)
# or:
./package-plugin.sh OnionDeck.zip   # builds + zips a Decky-installable plugin
```

## Install this plugin in Decky

- **Zip:** copy `OnionDeck.zip` to the Deck → Decky → *Developer/Plugin* → *Install plugin from zip*.
- **Manual:** put the plugin folder at `/home/deck/homebrew/plugins/OnionDeck/` containing `plugin.json`, `main.py`, `package.json`, `dist/index.js`, `py_modules/`, `LICENSE`, `README.md`. Restart Decky / reload plugins.
- Then open **Gaming Mode → Quick Access (…) → Decky → OnionDeck**.

### Updating later, from Gaming Mode

Open **OnionDeck → Plugin updates → Check for updates**. If a newer GitHub release exists, press **Install update**: the plugin downloads the release ZIP (direct GitHub first, then the mirrors), rejects anything that is not a safe single-folder `OnionDeck` archive with a valid `plugin.json`/`main.py`/matching version, compiles the new backend, backs up the current installation under `<DECKY_PLUGIN_RUNTIME_DIR>/update/backup/`, replaces the plugin files and runs `systemctl --no-block restart plugin_loader.service`. The panel reloads automatically; settings and OnionHop data live outside the plugin folder and are preserved. The log is at `<DECKY_PLUGIN_RUNTIME_DIR>/update/update.log` (also shown in the UI). If the loader restart fails, reboot the Deck to finish.

> The updater itself arrived in **v1.2.0**. If you are older than that, install v1.2.2 once from the release ZIP; subsequent updates work in-plugin. The release check is cached for 6 hours (`<DECKY_PLUGIN_SETTINGS_DIR>/update_check_cache.json`) to avoid GitHub's 60 requests/hour API limit; a stale cache is reused on HTTP 403. All downloads (CLI, mirrors, plugin ZIP, bridge lists) now use **aiohttp** asynchronously with `allow_redirects=True`, `User-Agent: Decky-OnionHop/1.2.2`, status/Content-Type/size checks and `decky.logger.error` diagnostics; plugin ZIPs are additionally checked for the `PK` magic.

---

## How it works (honest design)

1. **Python backend** (`main.py`, Decky `Plugin`): spawns `OnionHopV3.Cli` with **no args** (interactive REPL), own process group, a **private XDG sandbox**, `stdin` pipes; sends `json on`, `logs off`, then one command per line (`connect …`, `disconnect`, `newnym`, `exit-country`, `proxy on|off`, `snowflake start|stop|status`, `scan`, `update-bridges`, `deps`, `status`, `version`, `snowflake …`). Command completion is detected by OnionHop's REPL prompt; a global lock serializes commands.
2. **Real `connect`** maps settings to OnionHop V3 CLI flags, verified against OnionHop `ParseConnectRequest`:
   `--smart on|off --mode proxy|tun [--tun-core … --tun-stack … | --proxy-scope …] --engine auto|classic|arti|artihop --bridges on|off --bridge-type … --bridge-source … [--sni …] --exit … --entry … [--exit-fingerprint …] --dns … --onion-dns-proxy on|off --snowflake-amp on|off [--lan on [--lan-interface …]]`.
3. **Independent truth** (not just trusting CLI text):
   - **SOCKS5 probe** (greeting) + optional **SOCKS5 CONNECT** with remote DNS to `check.torproject.org:443`.
   - **Tor control port**, cookie auth, from `<sandbox>/OnionHop/tor-data/control_port.txt` + `control_auth_cookie`: `GETINFO version`, `status/bootstrap-phase` (`PROGRESS=`), `traffic/read`, `traffic/written`, `net/listeners/socks`; `SIGNAL NEWNYM` fallback. *(Only the **classic** Tor engine exposes OnionHop's Tor‑compatible control port; Arti/ArtiHop may not.)*
   - **`connected`** is reported **only** if SOCKS actually answers **and** OnionHop reports connected (or Tor control says so). Otherwise it's honestly `false`.
4. **Clean shutdown**: `_unload` sends `disconnect`, SIGTERM (OnionHop stops Tor/sing‑box cleanly), then kills the process group. Same on plugin uninstall. Second SIGTERM to OnionHop forces exit (its own behavior).
5. **Output parsing is best‑effort only**; probes are authoritative. OnionHop version/build differences degrade gracefully (fields become `null`, not fake values).

Backend API (all async, callable from TS `callable<…>("name")`): `get_status`, `get_settings`, `update_settings`, `set_setting`, `get_onionhop_info`, `detect_cli`, `set_cli_path`, `connect`, `disconnect`, `restart`, `new_identity`, `set_exit_country`, `set_system_proxy`, `set_mode`, `set_engine`, `snowflake_start`, `snowflake_stop`, `snowflake_status`, `scan_bridges`, `update_bridges`, `ensure_deps`, `install_onionhop`, `test_tor_connection`, `get_logs`, `clear_logs`, `run_cli_command`, **`get_sudo_status` / `set_sudo_password` / `clear_sudo_password`**, **`set_bridge_source` / `get_bridges_info` / `update_vpn_russia_bridges` / `set_custom_bridges`**, **`get_update_info` / `install_update` / `get_update_log` / `get_diagnostics` / `get_install_progress`**. Every public method is wrapped: failures return `{ok: false, code, error, hint, method}` instead of raising to Decky. Events: `oniondeck_status`, `oniondeck_log`.

---

## Steam Deck Gaming Mode usage tips

- **Proxy mode + Steam proxy**: set Steam → Settings → Network → Proxy to `SOCKS5 127.0.0.1:9050`; or per‑game. `.onion` needs remote DNS. Local‑only scope avoids OnionHop touching system proxy.
- **TUN mode**: full system routing; needs **root** (Decky backend has it) + sing‑box/Xray + network firewall permitting; **kills games' UDP** risk, anti‑cheat may break. On SteamOS, TUN + Steam interactions aren't guaranteed; test. `gVisor` stack is the Linux default. See OnionHop README "TUN/VPN Mode".
- **Controllers**: everything is on‑screen buttons/toggles in the Decky panel; no terminal needed in Gaming Mode.
- **Privacy**: New Identity ≠ new Steam login; Tor exit IP changes don't make games anonymous.

---

## Not done / honest limits

- **Not tested on physical Steam Deck hardware** in this build; verified: TS typechecks + `rollup` build; Python `py_compile`; async manager + Tor‑control + SOCKS5 + plugin lifecycle tested locally against a **fake CLI** and a **fake Tor control server**; `build_connect_args` unit‑tested. **No real OnionHop V3 + Tor run was performed here** (no .NET 9 / SteamOS in this environment). Real behavior depends on your OnionHop V3 version.
- We can't expose OnionHop features its CLI doesn't expose (e.g. **kill switch**, **tor‑only** (Windows‑only), custom bridge *lines* editing is via OnionHop's own saved settings/CLI `scan --use`; `CustomBridges` come from OnionHop's settings file, not this UI; **Arti** NEWNYM unsupported by OnionHop; relay browser; bridge‑scanner `--use` apply; hybrid split‑tunneling; snowflake‑proxy NAT details beyond CLI text). Use `run_cli_command`.
- OnionHop **GUI** isn't controlled; only `OnionHopV3.Cli`. Auto‑download picks `OnionHopCLI-*-linux-x64.tar.gz`/`linux-arm64`; if release asset naming changes, set the CLI path manually.
- System proxy in Gaming Mode depends on SteamOS; `local` + TUN are recommended.
- No telemetry; no secrets stored by this plugin.

---

## License

OnionDeck is GPL‑3.0‑or‑later (see `LICENSE`). OnionHop is a separate GPL‑3.0 work by its own authors (`github.com/center2055/OnionHop`); Tor, sing‑box, Xray, pluggable transports, etc. remain under their own licenses. Decky Loader is BSD‑3‑Clause; `@decky/*` packages and `react-icons` are under their own licenses.
