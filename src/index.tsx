import { useCallback, useEffect, useRef, useState } from "react";
import {
  ButtonItem,
  ConfirmModal,
  DropdownItem,
  Field,
  PanelSection,
  PanelSectionRow,
  Spinner,
  TextField,
  ToggleField,
  showModal,
  staticClasses,
  type ShowModalResult,
} from "@decky/ui";
import { addEventListener, removeEventListener, callable, definePlugin, toaster } from "@decky/api";
import { FaShip, FaSyncAlt, FaPowerOff, FaRandom, FaDownload, FaKey, FaFolderOpen } from "react-icons/fa";

// ---------------------------------------------------------------------------
// Backend callables (Python `Plugin` methods)
// ---------------------------------------------------------------------------

type AnyObj = Record<string, any>;
type Lang = "ru" | "en";

const getStatus = callable<[], AnyObj>("get_status");
const getSettings = callable<[], AnyObj>("get_settings");
const updateSettings = callable<[patch: AnyObj], AnyObj>("update_settings");
const getOnionhopInfo = callable<[], AnyObj>("get_onionhop_info");
const detectCli = callable<[], AnyObj>("detect_cli");
const setCliPath = callable<[path: string], AnyObj>("set_cli_path");
const browseFolders = callable<[path?: string], AnyObj>("browse_folders");
const connect = callable<[overrides?: AnyObj], AnyObj>("connect");
const disconnect = callable<[], AnyObj>("disconnect");
const restart = callable<[], AnyObj>("restart");
const newIdentity = callable<[], AnyObj>("new_identity");
const setExitCountry = callable<[cc: string], AnyObj>("set_exit_country");
const setSystemProxy = callable<[enabled: boolean], AnyObj>("set_system_proxy");
const snowflakeStart = callable<[capacity?: number], AnyObj>("snowflake_start");
const snowflakeStop = callable<[], AnyObj>("snowflake_stop");
const snowflakeStatus = callable<[], AnyObj>("snowflake_status");
const scanBridges = callable<[bridgeType: string, count?: number], AnyObj>("scan_bridges");
const updateBridges = callable<[], AnyObj>("update_bridges");
const ensureDeps = callable<[], AnyObj>("ensure_deps");
const installOnionhop = callable<[tag?: string, assetUrl?: string], AnyObj>("install_onionhop");
const testTorConnection = callable<[], AnyObj>("test_tor_connection");
const getLogs = callable<[limit?: number], string[]>("get_logs");
const getSudoStatus = callable<[], AnyObj>("get_sudo_status");
const setSudoPassword = callable<[password: string], AnyObj>("set_sudo_password");
const setBridgeSource = callable<[source: string], AnyObj>("set_bridge_source");
const getBridgesInfo = callable<[], AnyObj>("get_bridges_info");
const updateVpnRussiaBridges = callable<[], AnyObj>("update_vpn_russia_bridges");
const setCustomBridges = callable<[text: string], AnyObj>("set_custom_bridges");
const getUpdateInfo = callable<[], AnyObj>("get_update_info");
const installUpdate = callable<[], AnyObj>("install_update");
const getUpdateLog = callable<[], AnyObj>("get_update_log");
const getDiagnostics = callable<[], AnyObj>("get_diagnostics");
const getInstallProgress = callable<[], AnyObj>("get_install_progress");

// ---------------------------------------------------------------------------
// Status shape
// ---------------------------------------------------------------------------

interface OnionStatus {
  cli_found: boolean;
  cli_path: string | null;
  cli_running: boolean;
  cli_version: string | null;
  connected: boolean;
  connecting: boolean;
  connection_status: string;
  status_message: string;
  ip: string | null;
  socks: string;
  socks_open: boolean;
  http: string | null;
  http_open: boolean;
  mode: string;
  engine: string;
  tor_control_available: boolean;
  tor_control_error: string | null;
  tor_bootstrap: number | null;
  tor_bootstrap_summary: string | null;
  tor_version: string | null;
  bytes_read: number | null;
  bytes_written: number | null;
  tor_listeners_socks: string | null;
  system_proxy: boolean | null;
  checked_at: number | null;
}

const EMPTY_STATUS: OnionStatus = {
  cli_found: false,
  cli_path: null,
  cli_running: false,
  cli_version: null,
  connected: false,
  connecting: false,
  connection_status: "Disconnected",
  status_message: "",
  ip: null,
  socks: "127.0.0.1:9050",
  socks_open: false,
  http: "127.0.0.1:9080",
  http_open: false,
  mode: "proxy",
  engine: "auto",
  tor_control_available: false,
  tor_control_error: null,
  tor_bootstrap: null,
  tor_bootstrap_summary: null,
  tor_version: null,
  bytes_read: null,
  bytes_written: null,
  tor_listeners_socks: null,
  system_proxy: null,
  checked_at: null,
};

// ---------------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------------

type TabId = "status" | "connection" | "bridges" | "cli" | "snowflake" | "updates" | "logs";

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "status", label: "Статус / Status" },
  { id: "connection", label: "Подключение / Connection" },
  { id: "bridges", label: "Мосты / Bridges" },
  { id: "cli", label: "OnionHop CLI" },
  { id: "snowflake", label: "Snowflake" },
  { id: "updates", label: "Обновления / Updates" },
  { id: "logs", label: "Логи / Logs" },
];

// ---------------------------------------------------------------------------
// i18n: [English, Русский]
// ---------------------------------------------------------------------------

const L: Record<string, [string, string]> = {
  appName: ["OnionDeck", "OnionDeck"],
  language: ["Language", "Язык"],
  english: ["English", "English"],
  russian: ["Russian", "Русский"],
  statusTitle: ["OnionHop", "OnionHop"],
  connected: ["Connected", "Подключено"],
  connecting: ["Connecting…", "Подключение…"],
  disconnected: ["Disconnected", "Отключено"],
  torSocks: ["Tor SOCKS", "Tor SOCKS"],
  torHttp: ["Tor HTTP", "Tor HTTP"],
  torControl: ["Tor control", "Управление Tor"],
  unavailable: ["n/a", "нет"],
  bootstrap: ["bootstrap", "инициализация"],
  traffic: ["traffic", "трафик"],
  cli: ["OnionHop CLI", "OnionHop CLI"],
  running: ["running", "запущен"],
  found: ["found", "найден"],
  notFound: ["not found", "не найден"],
  connect: ["Connect to Tor", "Подключиться к Tor"],
  disconnect: ["Disconnect", "Отключиться"],
  reconnect: ["Reconnect", "Переподключиться"],
  newIdentity: ["New Identity (new circuit)", "Новая личность (новый маршрут)"],
  testTor: ["Test Tor connection", "Проверить соединение Tor"],
  connectingToast: ["Connecting…", "Подключение…"],
  disconnectedToast: ["Disconnected", "Отключено"],
  reconnectingToast: ["Reconnecting…", "Переподключение…"],
  identityToast: ["Requested a new Tor identity", "Запрошена новая личность Tor"],
  connectFail: ["Connection did not complete; see logs", "Подключение не завершилось — смотрите логи"],
  torTestOk: ["SOCKS5 CONNECT + control OK", "SOCKS5 CONNECT и управление Tor — OK"],
  torTestFail: ["check failed", "проверка не пройдена"],
  connectionTitle: ["Connection", "Подключение"],
  smartConnect: ["Smart Connect", "Умное подключение"],
  smartConnectDesc: ["Auto-pick the best route & bridges for your network", "Автоматически выбрать лучший маршрут и мосты для сети"],
  mode: ["Mode", "Режим"],
  proxyMode: ["Proxy mode (no admin)", "Прокси (без прав администратора)"],
  tunMode: ["TUN / VPN mode (admin, all traffic)", "TUN / VPN (весь трафик, нужны права)"],
  sudoNote: ["TUN mode needs root/sudo. Enter your password on connect.", "Для TUN нужны права root/sudo. Пароль запросится при подключении."],
  sudoReady: ["Password accepted", "Пароль принят"],
  sudoChange: ["Change password", "Изменить пароль"],
  engine: ["Tor engine", "Движок Tor"],
  engineDesc: ["Arti has no NEWNYM; reconnect to rotate. ArtiHop = fast 2-hop.", "Arti не поддерживает NEWNYM — переподключитесь. ArtiHop — быстрый 2-хоп."],
  proxyScope: ["Proxy scope", "Область прокси"],
  proxyScopeDesc: ["On Steam Deck 'local only' + Steam proxy is safest; TUN routes everything.", "На Steam Deck безопаснее 'только локально' + прокси Steam; TUN маршрутизирует весь трафик."],
  scopeLocal: ["Local only — don't touch system proxy", "Только локально — не трогать системный прокси"],
  scopeSocks: ["System SOCKS for browsers/.onion", "Системный SOCKS для браузера/.onion"],
  scopeSystem: ["System-wide proxy", "Системный прокси"],
  tunStack: ["TUN stack", "Стек TUN"],
  tunCore: ["TUN core", "Ядро TUN"],
  bridges: ["Use bridges", "Использовать мосты"],
  bridgesDesc: ["For censored networks", "Для сетей с цензурой"],
  bridgeType: ["Bridge type", "Тип моста"],
  bridgeSource: ["Bridge list", "Список мостов"],
  sniFronts: ["SNI / fronts", "SNI / фронты"],
  sniDesc: ["comma-separated hosts for snowflake/meek/webtunnel", "хосты через запятую для snowflake/meek/webtunnel"],
  dnsProvider: ["DNS-over-Tor provider", "Провайдер DNS-through-Tor"],
  onionDns: ["Full DNS-over-Tor (.onion DNS proxy)", "Полный DNS-through-Tor (.onion DNS-прокси)"],
  onionDnsDesc: ["needs admin", "нужны права администратора"],
  snowflakeAmp: ["Snowflake AMP fronting", "Snowflake AMP fronting"],
  exitCountry: ["Exit country", "Выходная страна"],
  exitCountryDesc: ["'auto' or ISO code, e.g. de, us. Applied live.", "'auto' или код ISO, например de, us. Применяется сразу."],
  applyExit: ["Apply exit country now", "Применить страну выхода"],
  entryCountry: ["Entry country", "Входная страна"],
  entryCountryDesc: ["'auto' or ISO code. Classic engine; ignored with bridges.", "'auto' или код ISO. Движок Classic; игнорируется с мостами."],
  exitFingerprint: ["Pinned exit relay (40-hex fingerprint)", "Закреплённый выходной узел (40 hex)"],
  exitFingerprintDesc: ["optional, Classic engine", "необязательно, движок Classic"],
  systemProxy: ["System proxy", "Системный прокси"],
  systemProxyDesc: ["OnionHop sets the OS proxy while connected (Proxy mode, 'system' scope).", "OnionHop ставит системный прокси во время подключения (режим Proxy, область 'system')."],
  lanShare: ["Share proxy on LAN", "Делиться прокси в LAN"],
  lanShareDesc: ["listen on all interfaces", "слушать на всех интерфейсах"],
  lanInterface: ["LAN interface", "Интерфейс LAN"],
  lanInterfaceDesc: ["e.g. wlan0; empty = all", "например wlan0; пусто = все"],
  sourceAuto: ["Auto", "Авто"],
  sourceOnline: ["Online (Tor bridge service)", "Онлайн (служба мостов Tor)"],
  sourceCollector: ["OnionHop collector", "Коллектор OnionHop"],
  sourceOffline: ["Offline (bundled)", "Офлайн (встроенные)"],
  sourceVpnRussia: ["VPN RUSSIA (igareck TOR-BRIDGES)", "VPN RUSSIA (igareck TOR-BRIDGES)"],
  sourceCustom: ["CUSTOM LIST (my bridges)", "CUSTOM LIST (мои мосты)"],
  vpnInfo: ["Bridges from github.com/igareck/vpn-configs-for-russia (TOR-BRIDGES).", "Мосты из github.com/igareck/vpn-configs-for-russia (TOR-BRIDGES)."],
  updateVpn: ["Update VPN RUSSIA list", "Обновить список VPN RUSSIA"],
  bridgesLoaded: ["loaded", "загружено"],
  bridgesNone: ["not loaded yet", "ещё не загружено"],
  customInfo: ["Paste your own bridge lines (one per line), then save.", "Вставьте свои строки мостов (по одной на строку) и сохраните."],
  customLabel: ["My bridge list", "Мой список мостов"],
  saveCustom: ["Save bridge list", "Сохранить список мостов"],
  savedBridges: ["bridge lines saved", "строк мостов сохранено"],
  snowflakeTitle: ["Volunteer as Snowflake proxy", "Стать Snowflake-прокси"],
  snowflakeInfo: ["Help censored users reach Tor. Independent of your own connection.", "Помогите пользователям с цензурой выйти в Tor. Не зависит от вашего соединения."],
  capacity: ["Capacity", "Ёмкость"],
  capacityDesc: ["max concurrent clients; 0 = unlimited", "макс. одновременных клиентов; 0 = без ограничений"],
  start: ["Start", "Запустить"],
  stop: ["Stop", "Остановить"],
  status: ["Status", "Статус"],
  serving: ["serving", "работает"],
  notRunning: ["not running", "не запущен"],
  bridgesSetup: ["Bridges & setup", "Мосты и настройка"],
  scanBridges: ["Scan bridges", "Сканировать мосты"],
  updateBridges: ["Update bridges", "Обновить мосты"],
  ensureDeps: ["Ensure Tor dependencies", "Проверить зависимости Tor"],
  programTitle: ["OnionHop program", "Программа OnionHop"],
  cliPath: ["OnionHopV3.Cli path", "Путь к OnionHopV3.Cli"],
  cliPathDesc: ["leave empty to autodetect", "оставьте пустым для автопоиска"],
  browseFolders: ["Browse folders", "Обзор папок"],
  selectFolder: ["Select folder", "Выбрать папку"],
  parentFolder: ["Parent folder", "Родительская папка"],
  currentFolder: ["Current folder", "Текущая папка"],
  saveDetect: ["Save path & re-detect", "Сохранить путь и найти"],
  redetect: ["Re-detect OnionHop", "Найти OnionHop снова"],
  installCli: ["Install / update OnionHop CLI (mirrors)", "Установить / обновить OnionHop CLI (зеркала)"],
  installAttempt: ["OnionHop CLI install attempted", "Попытка установки OnionHop CLI"],
  dataDir: ["data", "данные"],
  logsTitle: ["Logs", "Логи"],
  showLog: ["Show log", "Показать лог"],
  refreshLog: ["Refresh log", "Обновить лог"],
  noOutput: ["(no output)", "(нет вывода)"],
  sudoTitle: ["Password for TUN / VPN mode", "Пароль для режима TUN / VPN"],
  sudoDesc: ["TUN mode re-routes all traffic and needs sudo. The password is used only in memory and is never saved.", "Режим TUN перенаправляет весь трафик и требует sudo. Пароль используется только в памяти и никогда не сохраняется."],
  passwordLabel: ["Password", "Пароль"],
  cancel: ["Cancel", "Отмена"],
  ok: ["OK", "OK"],
  errorTitle: ["OnionDeck error", "Ошибка OnionDeck"],
  pathSet: ["CLI path set", "Путь к CLI сохранён"],
  sfStarted: ["Snowflake proxy started", "Snowflake-прокси запущен"],
  sfStopped: ["Snowflake proxy stopped", "Snowflake-прокси остановлен"],
  bridgesUpdated: ["Bridges updated", "Мосты обновлены"],
  scanStarted: ["Bridge scan started", "Сканирование мостов начато"],
  depsChecked: ["Dependencies checked", "Зависимости проверены"],
  vpnUpdated: ["VPN RUSSIA list updated", "Список VPN RUSSIA обновлён"],
  vpnFailed: ["Could not load VPN RUSSIA bridges", "Не удалось загрузить мосты VPN RUSSIA"],
  updatesTitle: ["Plugin updates", "Обновления плагина"],
  currentVersion: ["Installed version", "Установленная версия"],
  checkUpdates: ["Check for updates", "Проверить обновления"],
  checkingUpdates: ["Checking…", "Проверка…"],
  updateAvailable: ["Update available", "Доступно обновление"],
  upToDate: ["Up to date", "Обновлений нет"],
  installUpdate: ["Install update", "Установить обновление"],
  installingUpdate: ["Installing…", "Установка…"],
  updateConfirmTitle: ["Install plugin update?", "Установить обновление плагина?"],
  updateConfirmDesc: ["The update will replace plugin files and restart Decky Loader. The panel will reload.", "Обновление заменит файлы плагина и перезапустит Decky Loader. Панель перезагрузится."],
  updateRestart: ["Update installed. Decky Loader is restarting…", "Обновление установлено. Decky Loader перезапускается…"],
  updateNotAvailable: ["You already have the latest version", "У вас уже последняя версия"],
  updateLog: ["Update log", "Лог обновления"],
  showUpdateLog: ["Show update log", "Показать лог обновления"],
  diagnostics: ["Diagnostics", "Диагностика"],
  errCliNotFound: ["OnionHop CLI is not installed. Use 'Install / update OnionHop CLI' below.", "OnionHop CLI не установлен. Нажмите «Установить / обновить OnionHop CLI» ниже."],
  errCliStartFailed: ["OnionHop CLI could not be started. Check the update log and diagnostics.", "Не удалось запустить OnionHop CLI. Проверьте лог обновления и диагностику."],
  errUpdateCheckFailed: ["Could not reach GitHub releases. Try again later.", "Не удалось связаться с GitHub releases. Повторите позже."],
  errUpdateFailed: ["Update failed. Check the update log.", "Обновление не удалось. Проверьте лог обновления."],
  cliTagLabel: ["Release tag or .tar.gz URL (optional)", "Тег релиза или ссылка на .tar.gz (необязательно)"],
  cliTagDesc: ["Leave empty to auto-detect. If GitHub is blocked, enter v3.12 or a direct asset URL.", "Оставьте пустым для автоопределения. Если GitHub недоступен, укажите v3.12 или прямую ссылку на архив."],
  cliInstalling: ["Installing CLI…", "Установка CLI…"],
  cliInstalled: ["OnionHop CLI installed", "OnionHop CLI установлен"],
  phaseMetadata: ["Checking release…", "Проверка релиза…"],
  phaseDownload: ["Downloading…", "Загрузка…"],
  phaseVerify: ["Verifying…", "Проверка…"],
  phaseExtract: ["Extracting…", "Распаковка…"],
  phaseDeps: ["Installing Tor dependencies…", "Установка зависимостей Tor…"],
  phaseDone: ["Done", "Готово"],
  phaseError: ["Error", "Ошибка"],
  phaseUpdate: ["Updating plugin…", "Обновление плагина…"],
  tabHint: ["LB ◀  Tab  ▶ RB", "LB ◀  Вкладка  ▶ RB"],
};

// ---------------------------------------------------------------------------
// Password modal (value never persisted)
// ---------------------------------------------------------------------------

function showPasswordModal(t: (key: string) => string): Promise<string | null> {
  return new Promise((resolve) => {
    let value = "";
    let finished = false;
    let modal: ShowModalResult;
    const finish = (v: string | null) => {
      if (finished) return;
      finished = true;
      resolve(v);
    };
    const render = () => (
      <ConfirmModal
        strTitle={t("sudoTitle")}
        strDescription={
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div>{t("sudoDesc")}</div>
            <TextField
              label={t("passwordLabel")}
              value={value}
              bIsPassword
              onChange={(e) => {
                value = e.target.value;
                modal.Update(render());
              }}
            />
          </div>
        }
        strOKButtonText={t("ok")}
        strCancelButtonText={t("cancel")}
        bDisableBackgroundDismiss={true}
        onOK={() => {
          finish(value);
          modal.Close();
        }}
        onCancel={() => {
          finish(null);
          modal.Close();
        }}
      />
    );
    modal = showModal(render(), undefined, { strTitle: t("sudoTitle") });
    modal.ClosedPromise.then(() => finish(null));
  });
}

// ---------------------------------------------------------------------------
// Folder browser modal (replace typing paths)
// ---------------------------------------------------------------------------

function showFolderBrowser(t: (key: string) => string): Promise<string | null> {
  return new Promise((resolve) => {
    let finished = false;
    let modal: ShowModalResult;
    const currentPath = { value: "" };
    const entries: { name: string; path: string; is_dir: boolean }[] = [];
    const parentPath = { value: "" as string | null };

    const finish = (v: string | null) => {
      if (finished) return;
      finished = true;
      resolve(v);
    };

    const loadFolder = async (path: string) => {
      try {
        const res = await browseFolders(path);
        if (res.ok) {
          currentPath.value = res.path;
          parentPath.value = res.parent ?? null;
          entries.length = 0;
          entries.push(...(res.entries as { name: string; path: string; is_dir: boolean }[]));
        } else {
          currentPath.value = path;
          entries.length = 0;
        }
      } catch {
        /* noop */
      }
      modal.Update(render());
    };

    const render = () => (
      <div style={{ display: "flex", flexDirection: "column", gap: 10, width: 440, maxHeight: 540, overflow: "hidden" }}>
        <div style={{ fontWeight: 600 }}>{t("browseFolders")}</div>
        <div style={{ fontSize: 10, opacity: 0.75, wordBreak: "break-all", padding: 6, background: "#111", borderRadius: 4, border: "1px solid #333" }}>
          {t("currentFolder")}: {currentPath.value || "(root)"}
        </div>
        <div style={{ flex: 1, overflowY: "auto", maxHeight: 320, display: "flex", flexDirection: "column", gap: 2 }}>
          {parentPath.value ? (
            <div
              style={{
                padding: 6,
                background: "#222",
                borderRadius: 4,
                cursor: "pointer",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
              onClick={() => loadFolder(parentPath.value!)}
            >
              <span>↑ {t("parentFolder")}</span>
              <span style={{ opacity: 0.5, fontSize: 10 }}>{parentPath.value}</span>
            </div>
          ) : null}
          {entries.map((entry) => (
            <div
              key={entry.path}
              style={{
                padding: 6,
                background: "#1a1a1a",
                borderRadius: 4,
                cursor: "pointer",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
              onClick={() => loadFolder(entry.path)}
            >
              <span>📁 {entry.name}</span>
              <span style={{ opacity: 0.4, fontSize: 10 }}>{entry.is_dir ? "dir" : "file"}</span>
            </div>
          ))}
          {entries.length === 0 && (
            <div style={{ padding: 6, opacity: 0.6, fontSize: 11 }}>Нет записей / No entries</div>
          )}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 4 }}>
          <button
            onClick={() => { finish(null); modal.Close(); }}
            style={{
              padding: "6px 14px",
              fontSize: 11,
              background: "#333",
              color: "#ddd",
              border: "1px solid #555",
              borderRadius: 4,
              cursor: "pointer",
            }}
          >
            {t("cancel")}
          </button>
          <button
            onClick={() => { finish(currentPath.value || null); modal.Close(); }}
            style={{
              padding: "6px 14px",
              fontSize: 11,
              background: "#5fbf5f",
              color: "#111",
              border: "none",
              borderRadius: 4,
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            {t("selectFolder")}
          </button>
        </div>
      </div>
    );

    modal = showModal(render(), undefined, { strTitle: t("browseFolders") });
    modal.ClosedPromise.then(() => finish(null));

    loadFolder("");
  });
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type Opt = { data: string; label: string };
function makeOpts(lang: Lang, items: Array<[string, string, string]>): Opt[] {
  return items.map(([data, en, ru]) => ({ data, label: lang === "ru" ? ru : en }));
}

function fmtBytes(n: number | null): string {
  if (n == null) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = n;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u++;
  }
  return `${v.toFixed(u === 0 ? 0 : 1)} ${units[u]}`;
}

function toast(title: string, body: string) {
  try {
    toaster.toast({ title, body });
  } catch {
    /* noop */
  }
}

function describeError(res: any, t: (key: string) => string): string {
  if (!res || typeof res !== "object") return String(res ?? "unknown error");
  const code = String(res.code || "").replace(/[^A-Za-z0-9_]/g, "");
  const key = `err_${code}`;
  const base = L[key] ? t(key) : "";
  const detail = res.error ? String(res.error) : "";
  if (base && detail) return `${base} (${detail.slice(0, 300)})`;
  return detail || base || "unknown error";
}

const PHASE_KEYS: Record<string, string> = {
  metadata: "phaseMetadata",
  download: "phaseDownload",
  verify: "phaseVerify",
  extract: "phaseExtract",
  deps: "phaseDeps",
  done: "phaseDone",
  error: "phaseError",
  update: "phaseUpdate",
};

function progressLabel(p: AnyObj | null, t: (key: string) => string): string {
  if (!p) return "";
  const phase = String(p.phase || "idle");
  const msg = String(p.message || "");
  const base = msg || (PHASE_KEYS[phase] ? t(PHASE_KEYS[phase]) : "");
  const total = Number(p.total || 0);
  const received = Number(p.received || 0);
  let extra = "";
  if (total > 0 && received > 0) {
    const pct = Math.max(0, Math.min(100, Math.round((received / total) * 100)));
    extra = ` ${pct}% (${(received / 1048576).toFixed(1)}/${(total / 1048576).toFixed(1)} MB)`;
  }
  return `${base}${extra}`;
}

function ProgressBar({ progress }: { progress: AnyObj | null }) {
  const total = Number(progress?.total || 0);
  const received = Number(progress?.received || 0);
  const pct = total > 0 ? Math.max(2, Math.min(100, Math.round((received / total) * 100))) : 0;
  return (
    <div style={{ width: "100%", height: 4, background: "#333", borderRadius: 2, overflow: "hidden", marginTop: 3 }}>
      <div style={{ width: `${pct}%`, height: "100%", background: "#5fbf5f", transition: "width 0.2s" }} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------

function Content() {
  const [lang, setLang] = useState<Lang>("ru");
  const t = useCallback((key: string) => (L[key] ? L[key][lang === "ru" ? 1 : 0] : key), [lang]);

  const [status, setStatus] = useState<OnionStatus>(EMPTY_STATUS);
  const [settings, setSettings] = useState<AnyObj>({});
  const [info, setInfo] = useState<AnyObj>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [cliPathDraft, setCliPathDraft] = useState<string>("");
  const [exitDraft, setExitDraft] = useState<string>("auto");
  const [entryDraft, setEntryDraft] = useState<string>("auto");
  const [sniDraft, setSniDraft] = useState<string>("");
  const [lanIfaceDraft, setLanIfaceDraft] = useState<string>("");
  const [exitFpDraft, setExitFpDraft] = useState<string>("");
  const [customDraft, setCustomDraft] = useState<string>("");
  const [bridgeInfo, setBridgeInfo] = useState<AnyObj>({});
  const [logs, setLogs] = useState<string[]>([]);
  const [showLogs, setShowLogs] = useState(false);
  const [sfCapacity, setSfCapacity] = useState<string>("0");
  const [sudoReady, setSudoReady] = useState(false);
  const [isRoot, setIsRoot] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<AnyObj | null>(null);
  const [updateBusy, setUpdateBusy] = useState(false);
  const [updateMessage, setUpdateMessage] = useState("");
  const [showUpdateLog, setShowUpdateLog] = useState(false);
  const [updateLogText, setUpdateLogText] = useState("");
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [diagnostics, setDiagnostics] = useState<AnyObj | null>(null);
  const [backendError, setBackendError] = useState("");
  const [installProgress, setInstallProgress] = useState<AnyObj | null>(null);
  const [cliInstallBusy, setCliInstallBusy] = useState(false);
  const [cliTagDraft, setCliTagDraft] = useState("");

  // ---- tabs ----
  const [activeTab, setActiveTab] = useState<TabId>("status");
  const tabRef = useRef<TabId>("status");

  const goToTab = (tab: TabId) => {
    setActiveTab(tab);
    tabRef.current = tab;
  };
  const prevTab = () => {
    const idx = TABS.findIndex((t) => t.id === tabRef.current);
    const next = idx <= 0 ? TABS[TABS.length - 1].id : TABS[idx - 1].id;
    goToTab(next);
  };
  const nextTab = () => {
    const idx = TABS.findIndex((t) => t.id === tabRef.current);
    const next = idx >= TABS.length - 1 ? TABS[0].id : TABS[idx + 1].id;
    goToTab(next);
  };

  // LB / RB keyboard + gamepad switching
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      if (k === "ArrowLeft" || k === "q" || k === "Q" || k === "LeftBracket") {
        e.preventDefault();
        prevTab();
      } else if (k === "ArrowRight" || k === "e" || k === "E" || k === "RightBracket") {
        e.preventDefault();
        nextTab();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const lbPressed = useRef(false);
  const rbPressed = useRef(false);
  useEffect(() => {
    let raf: number;
    const poll = () => {
      const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = gamepads[0];
      if (gp) {
        // Typical gamepad mapping: LB=button 4, RB=button 5
        const lb = gp.buttons[4]?.pressed;
        const rb = gp.buttons[5]?.pressed;
        if (lb && !lbPressed.current) {
          lbPressed.current = true;
          prevTab();
        }
        if (!lb) lbPressed.current = false;
        if (rb && !rbPressed.current) {
          rbPressed.current = true;
          nextTab();
        }
        if (!rb) rbPressed.current = false;
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, []);

  // ---- data loading ----
  const refresh = useCallback(async () => {
    try {
      const res = await getStatus();
      if (res && res.ok === false) {
        setBackendError(describeError(res, (k) => (L[k] ? L[k][0] : k)));
      } else {
        setBackendError("");
        setStatus({ ...EMPTY_STATUS, ...res });
      }
    } catch (e: any) {
      setBackendError(String(e?.message ?? e));
    }
  }, []);

  const loadBridgesInfo = useCallback(async () => {
    try {
      setBridgeInfo(await getBridgesInfo());
    } catch {
      /* noop */
    }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const s = await getSettings();
      setSettings(s);
      setLang(s.language === "en" ? "en" : "ru");
      setExitDraft(String(s.exit_country ?? "auto"));
      setEntryDraft(String(s.entry_country ?? "auto"));
      setSniDraft(String(s.sni ?? ""));
      setLanIfaceDraft(String(s.lan_interface ?? ""));
      setExitFpDraft(String(s.exit_fingerprint ?? ""));
      setCustomDraft(String(s.custom_bridges ?? ""));
      setCliPathDraft(String(s.cli_path ?? ""));
    } catch {
      /* noop */
    }
  }, []);

  const loadInfo = useCallback(async () => {
    try {
      setInfo(await getOnionhopInfo());
    } catch {
      /* noop */
    }
    try {
      const s = await getSudoStatus();
      setIsRoot(!!s.is_root);
      setSudoReady(!!s.ready);
    } catch {
      /* noop */
    }
  }, []);

  useEffect(() => {
    refresh();
    loadSettings();
    loadInfo();
    loadBridgesInfo();
  }, [refresh, loadSettings, loadInfo, loadBridgesInfo]);

  useEffect(() => {
    const listener = (s: AnyObj) => setStatus({ ...EMPTY_STATUS, ...s });
    const l = addEventListener<[AnyObj]>("oniondeck_status", listener);
    return () => removeEventListener("oniondeck_status", l);
  }, []);

  useEffect(() => {
    const listener = (p: AnyObj) => setInstallProgress(p);
    const l = addEventListener<[AnyObj]>("oniondeck_install_progress", listener);
    return () => removeEventListener("oniondeck_install_progress", l);
  }, []);

  // Pick up progress if the panel was opened mid-install.
  useEffect(() => {
    getInstallProgress()
      .then((p) => setInstallProgress(p))
      .catch(() => { /* noop */ });
  }, []);

  // ---- settings ----
  const patch = useCallback(async (key: string, value: any) => {
    try {
      setSettings(await updateSettings({ [key]: value }));
    } catch {
      /* noop */
    }
  }, []);

  const setBool = (key: string, v: boolean) => patch(key, v);
  const setStr = (key: string, v: string) => patch(key, v);

  const changeLang = async (next: Lang) => {
    setLang(next);
    await patch("language", next);
  };

  // ---- actions ----
  const run = useCallback(
    async (label: string, fn: () => Promise<any>, okMsg?: string) => {
      setBusy(label);
      try {
        const res = await fn();
        if (res && typeof res === "object" && res.ok === false && res.error) {
          toast(t("errorTitle"), describeError(res, t));
          return res;
        }
        if (okMsg && !(res && res.ok === false && !res.error)) toast("OnionDeck", okMsg);
        return res;
      } catch (e: any) {
        toast(t("errorTitle"), e?.message ? String(e.message) : String(e));
        return null;
      } finally {
        setBusy(null);
        refresh();
      }
    },
    [refresh, t],
  );

  const doConnect = async () => {
    const mode = settings.mode ?? "proxy";
    if (mode === "tun" && !sudoReady && !isRoot) {
      const pw = await showPasswordModal(t);
      if (pw === null) return;
      const res = await run("sudo", () => setSudoPassword(pw));
      if (!res || !res.ok) {
        toast(t("errorTitle"), String(res?.note ?? "sudo"));
        return;
      }
      setSudoReady(true);
    }
    const res = await run("connect", () => connect(), t("connectingToast"));
    if (res && res.ok === false) toast("OnionHop", t("connectFail"));
  };

  const loadLogs = async () => {
    try {
      setLogs(await getLogs(120));
    } catch {
      /* noop */
    }
  };

  const doInstallCli = async () => {
    if (cliInstallBusy) return;
    setCliInstallBusy(true);
    setBackendError("");
    setInstallProgress({ phase: "metadata", message: "", received: 0, total: null });
    try {
      const raw = cliTagDraft.trim();
      const isUrl = /^https?:\/\//i.test(raw);
      const res = await installOnionhop(isUrl ? "" : raw, isUrl ? raw : "");
      if (res && res.ok === false) {
        toast(t("errorTitle"), describeError(res, t));
        const p = await getInstallProgress().catch(() => null);
        if (p) setInstallProgress(p);
      } else {
        toast("OnionDeck", `${t("cliInstalled")}${res?.version ? ` ${String(res.version)}` : ""}`);
        if (res?.fallback_tag) {
          toast(t("errorTitle"), `Metadata unavailable; used fallback tag ${String(res.fallback_tag)}`);
        }
      }
      await loadInfo();
      await loadBridgesInfo();
    } catch (e: any) {
      const msg = String(e?.message ?? e);
      setBackendError(msg);
      toast(t("errorTitle"), msg);
    } finally {
      setCliInstallBusy(false);
      refresh();
    }
  };

  const confirmUpdate = () =>
    new Promise<boolean>((resolve) => {
      let modal: ShowModalResult;
      const render = () => (
        <ConfirmModal
          strTitle={t("updateConfirmTitle")}
          strDescription={t("updateConfirmDesc")}
          strOKButtonText={t("ok")}
          strCancelButtonText={t("cancel")}
          bDisableBackgroundDismiss={true}
          onOK={() => { resolve(true); modal.Close(); }}
          onCancel={() => { resolve(false); modal.Close(); }}
        />
      );
      modal = showModal(render(), undefined, { strTitle: t("updateConfirmTitle") });
      modal.ClosedPromise.then(() => resolve(false));
    });

  const checkUpdates = async () => {
    setUpdateBusy(true);
    setUpdateMessage("");
    try {
      const res = await getUpdateInfo();
      setUpdateInfo(res);
      if (res && res.ok === false) toast(t("errorTitle"), describeError(res, t));
      else if (res && !res.update_available) toast("OnionDeck", t("updateNotAvailable"));
    } catch (e: any) {
      const msg = String(e?.message ?? e);
      setUpdateInfo({ ok: false, error: msg });
      toast(t("errorTitle"), msg);
    } finally {
      setUpdateBusy(false);
    }
  };

  const doInstallUpdate = async () => {
    if (!(await confirmUpdate())) return;
    setUpdateBusy(true);
    setUpdateMessage("");
    try {
      const res = await installUpdate();
      if (res && res.ok === false) {
        setUpdateInfo(res);
        toast(t("errorTitle"), describeError(res, t));
      } else if (res && res.updated) {
        const msg = t("updateRestart");
        setUpdateMessage(msg);
        toast("OnionDeck", msg);
      } else {
        toast("OnionDeck", t("updateNotAvailable"));
      }
    } catch (e: any) {
      const msg = String(e?.message ?? e);
      setUpdateMessage(msg);
      toast(t("errorTitle"), msg);
    } finally {
      setUpdateBusy(false);
    }
  };

  const loadUpdateLog = async () => {
    try {
      const res = await getUpdateLog();
      setUpdateLogText(res?.log ?? "");
    } catch (e: any) {
      setUpdateLogText(String(e?.message ?? e));
    }
  };

  const loadDiagnostics = async () => {
    try {
      setDiagnostics(await getDiagnostics());
    } catch (e: any) {
      setDiagnostics({ error: String(e?.message ?? e) });
    }
  };

  const changeBridgeSource = async (src: string) => {
    await setStr("bridge_source", src);
    const res = await run("bridgeSource", () => setBridgeSource(src));
    if (src === "vpn-russia" && res && !res.vpn_russia_count) {
      const upd = await run("vpn", () => updateVpnRussiaBridges(), t("vpnUpdated"));
      if (!upd || !upd.ok) toast("OnionDeck", t("vpnFailed"));
    }
    loadBridgesInfo();
  };

  // ---- derived values ----
  const connected = status.connected;
  const engine = settings.engine ?? "auto";
  const mode = settings.mode ?? "proxy";
  const proxyScope = settings.proxy_scope ?? "local";
  const bridgeSource = String(settings.bridge_source ?? "auto");
  const customBridgeSource = bridgeSource === "custom" || bridgeSource === "vpn-russia";
  const newnymSupported = engine !== "arti";
  const vpnCount = Number(bridgeInfo.vpn_russia_count ?? 0);
  const customCount = Number(bridgeInfo.custom_count ?? 0);


  // ===================== Tab: Status =====================
  const renderStatus = () => (
    <>
      <PanelSection title={t("statusTitle")}>
        <PanelSectionRow>
          <div style={{ display: "flex", alignItems: "center", gap: 8, width: "100%" }}>
            <div style={{ width: 12, height: 12, borderRadius: 6, background: connected ? "#5fbf5f" : status.connecting ? "#e0b030" : "#888" }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>
                {connected ? t("connected") : status.connecting ? t("connecting") : t("disconnected")}
              </div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>
                {status.connection_status}
                {status.ip ? ` · IP ${status.ip}` : ""}
              </div>
            </div>
            {busy ? <Spinner width={18} height={18} /> : null}
          </div>
        </PanelSectionRow>

        <PanelSectionRow>
          <div style={{ fontSize: 12, opacity: 0.8, lineHeight: 1.5 }}>
            <div><code>{t("torSocks")}</code>: <code>{status.socks}</code> {status.socks_open ? "✓" : "✗"}</div>
            <div><code>{t("torHttp")}</code>: <code>{status.http ?? "off"}</code> {status.http ? (status.http_open ? "✓" : "✗") : ""}</div>
            {status.tor_control_available ? (
              <div>{t("torControl")}: ✓ {status.tor_version ?? ""} {status.tor_bootstrap != null ? `· ${t("bootstrap")} ${status.tor_bootstrap}%` : ""}</div>
            ) : (
              <div>{t("torControl")}: {status.tor_control_error ? t("unavailable") : "…"}</div>
            )}
            {status.tor_control_available ? <div>↓ {fmtBytes(status.bytes_read)} · ↑ {fmtBytes(status.bytes_written)}</div> : null}
            <div>{t("cli")}: {status.cli_running ? t("running") : status.cli_found ? t("found") : t("notFound")}{status.cli_version ? ` · ${status.cli_version}` : ""}</div>
          </div>
        </PanelSectionRow>

        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={connected ? () => run("disconnect", disconnect, t("disconnectedToast")) : doConnect}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }}>
              {connected ? <FaPowerOff /> : <FaShip />}
              {connected ? t("disconnect") : t("connect")}
            </div>
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy || !connected || !newnymSupported} onClick={() => run("newnym", newIdentity, t("identityToast"))}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }}><FaRandom /> {t("newIdentity")}</div>
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("restart", restart, t("reconnectingToast"))}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }}><FaSyncAlt /> {t("reconnect")}</div>
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("test", async () => {
            const r = await testTorConnection();
            toast("Tor", r.ok ? t("torTestOk") : `${t("torTestFail")}: socks=${r.socks_open} connect=${r.socks_connect}`);
            return r;
          })}>{t("testTor")}</ButtonItem>
        </PanelSectionRow>
      </PanelSection>
    </>
  );

  // ===================== Tab: Connection =====================
  const renderConnection = () => (
    <>
      <PanelSection title={t("connectionTitle")}>
        <PanelSectionRow>
          <ToggleField label={t("smartConnect")} description={t("smartConnectDesc")} checked={!!settings.smart_connect} onChange={(v) => setBool("smart_connect", v)} />
        </PanelSectionRow>
        <PanelSectionRow>
          <DropdownItem label={t("mode")} rgOptions={makeOpts(lang, [
            ["proxy", "Proxy mode (no admin)", "Прокси (без прав администратора)"],
            ["tun", "TUN / VPN mode (all traffic)", "TUN / VPN (весь трафик)"],
          ])} selectedOption={mode} onChange={(o) => setStr("mode", String(o.data))} />
        </PanelSectionRow>
        {mode === "tun" ? (
          <PanelSectionRow>
            <div style={{ fontSize: 12, opacity: 0.75, display: "flex", alignItems: "center", gap: 8 }}>
              <FaKey /> {t("sudoNote")} {sudoReady || isRoot ? `✓ ${t("sudoReady")}` : ""}
            </div>
          </PanelSectionRow>
        ) : null}
        {mode === "tun" && sudoReady && !isRoot ? (
          <PanelSectionRow>
            <ButtonItem layout="below" disabled={!!busy} onClick={async () => {
              const pw = await showPasswordModal(t);
              if (pw !== null) {
                const r = await run("sudo", () => setSudoPassword(pw));
                if (r?.ok) setSudoReady(true);
              }
            }}>{t("sudoChange")}</ButtonItem>
          </PanelSectionRow>
        ) : null}
        <PanelSectionRow>
          <DropdownItem label={t("engine")} description={t("engineDesc")} rgOptions={makeOpts(lang, [
            ["auto", "Auto (Smart Connect)", "Авто (умное подключение)"],
            ["classic", "Classic (tor)", "Classic (tor)"],
            ["arti", "Arti", "Arti"],
            ["artihop", "ArtiHop (fast 2-hop)", "ArtiHop (быстрый 2-хоп)"],
          ])} selectedOption={engine} onChange={(o) => setStr("engine", String(o.data))} />
        </PanelSectionRow>
        {mode === "proxy" ? (
          <PanelSectionRow>
            <DropdownItem label={t("proxyScope")} description={t("proxyScopeDesc")} rgOptions={makeOpts(lang, [
              ["local", "Local only", "Только локально"],
              ["socks", "System SOCKS", "Системный SOCKS"],
              ["system", "System proxy", "Системный прокси"],
            ])} selectedOption={proxyScope} onChange={(o) => setStr("proxy_scope", String(o.data))} />
          </PanelSectionRow>
        ) : (
          <>
            <PanelSectionRow><DropdownItem label={t("tunStack")} rgOptions={makeOpts(lang, [
              ["gvisor", "gVisor (default)", "gVisor (по умолчанию)"],
              ["mixed", "Mixed", "Mixed"],
              ["system", "System", "System"],
            ])} selectedOption={settings.tun_stack ?? "gvisor"} onChange={(o) => setStr("tun_stack", String(o.data))} /></PanelSectionRow>
            <PanelSectionRow><DropdownItem label={t("tunCore")} rgOptions={makeOpts(lang, [["sing-box", "sing-box", "sing-box"], ["xray", "Xray", "Xray"]])} selectedOption={settings.tun_core ?? "sing-box"} onChange={(o) => setStr("tun_core", String(o.data))} /></PanelSectionRow>
          </>
        )}
        <PanelSectionRow>
          <ToggleField label={t("bridges")} description={t("bridgesDesc")} checked={!!settings.bridges || customBridgeSource} disabled={customBridgeSource} onChange={(v) => setBool("bridges", v)} />
        </PanelSectionRow>

        <PanelSectionRow>
          <DropdownItem label={t("bridgeSource")} rgOptions={makeOpts(lang, [
            ["auto", "Auto", "Авто"],
            ["online", "Online (Tor bridge service)", "Онлайн (служба мостов Tor)"],
            ["collector", "OnionHop collector", "Коллектор OnionHop"],
            ["offline", "Offline (bundled)", "Офлайн (встроенные)"],
            ["vpn-russia", "VPN RUSSIA (igareck TOR-BRIDGES)", "VPN RUSSIA (igareck TOR-BRIDGES)"],
            ["custom", "CUSTOM LIST (my bridges)", "CUSTOM LIST (мои мосты)"],
          ])} selectedOption={bridgeSource} onChange={(o) => changeBridgeSource(String(o.data))} />
        </PanelSectionRow>
        {bridgeSource === "vpn-russia" ? (
          <>
            <PanelSectionRow><div style={{ fontSize: 12, opacity: 0.75 }}>{t("vpnInfo")}<div>{t("bridgesLoaded")}: {vpnCount || t("bridgesNone")}</div></div></PanelSectionRow>
            <PanelSectionRow>
              <ButtonItem layout="below" disabled={!!busy} onClick={() => run("vpn", () => updateVpnRussiaBridges(), t("vpnUpdated")).then(loadBridgesInfo)}>{t("updateVpn")}</ButtonItem>
            </PanelSectionRow>
          </>
        ) : null}
        {bridgeSource === "custom" ? (
          <>
            <PanelSectionRow><div style={{ fontSize: 12, opacity: 0.75 }}>{t("customInfo")}<div>{t("bridgesLoaded")}: {customCount}</div></div></PanelSectionRow>
            <PanelSectionRow>
              <Field label={t("customLabel")} description={t("customInfo")}>
                <textarea value={customDraft} rows={8} spellCheck={false}
                  onChange={(e) => setCustomDraft(e.target.value)}
                  style={{ width: "100%", boxSizing: "border-box", background: "#111", color: "#ddd", border: "1px solid #444", borderRadius: 4, fontFamily: "monospace", fontSize: 11 }} />
              </Field>
            </PanelSectionRow>
            <PanelSectionRow>
              <ButtonItem layout="below" disabled={!!busy} onClick={() => run("custom", () => setCustomBridges(customDraft), `${t("savedBridges")}: ${customCount}`).then(loadBridgesInfo)}>{t("saveCustom")}</ButtonItem>
            </PanelSectionRow>
          </>
        ) : null}

        <PanelSectionRow>
          <DropdownItem label={t("bridgeType")} rgOptions={makeOpts(lang, [
            ["automatic", "Automatic", "Автоматически"],
            ["obfs4", "obfs4", "obfs4"],
            ["snowflake", "Snowflake", "Snowflake"],
            ["webtunnel", "WebTunnel", "WebTunnel"],
            ["conjure", "Conjure", "Conjure"],
            ["meek-azure", "meek-azure", "meek-azure"],
            ["dnstt", "dnstt (DNS tunnel)", "dnstt (DNS-туннель)"],
            ["vanilla", "vanilla", "vanilla"],
            ["custom", "custom", "custom"],
          ])} selectedOption={settings.bridge_type ?? "automatic"} onChange={(o) => setStr("bridge_type", String(o.data))} />
        </PanelSectionRow>
        <PanelSectionRow>
          <Field label={t("sniFronts")} description={t("sniDesc")}>
            <TextField value={sniDraft} onChange={(e) => setSniDraft(e.target.value)} onBlur={() => setStr("sni", sniDraft)} />
          </Field>
        </PanelSectionRow>
        <PanelSectionRow><DropdownItem label={t("dnsProvider")} rgOptions={makeOpts(lang, [
          ["auto", "Auto", "Авто"],
          ["cloudflare", "Cloudflare", "Cloudflare"],
          ["quad9", "Quad9", "Quad9"],
          ["adguard", "AdGuard", "AdGuard"],
          ["mullvad", "Mullvad", "Mullvad"],
          ["opendns", "OpenDNS", "OpenDNS"],
          ["google", "Google", "Google"],
          ["custom", "Custom DoH", "Свой DoH"],
        ])} selectedOption={settings.dns ?? "auto"} onChange={(o) => setStr("dns", String(o.data))} /></PanelSectionRow>
        <PanelSectionRow><ToggleField label={t("onionDns")} description={t("onionDnsDesc")} checked={!!settings.onion_dns_proxy} onChange={(v) => setBool("onion_dns_proxy", v)} /></PanelSectionRow>
        <PanelSectionRow><ToggleField label={t("snowflakeAmp")} checked={!!settings.snowflake_amp} onChange={(v) => setBool("snowflake_amp", v)} /></PanelSectionRow>

        <PanelSectionRow>
          <Field label={t("exitCountry")} description={t("exitCountryDesc")}>
            <TextField value={exitDraft} onChange={(e) => setExitDraft(e.target.value)} onBlur={() => { const v = exitDraft.trim() || "auto"; setStr("exit_country", v); }} />
          </Field>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy || !connected} onClick={() => run("exit", () => setExitCountry(exitDraft.trim() || "auto"))}>{t("applyExit")}</ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <Field label={t("entryCountry")} description={t("entryCountryDesc")}>
            <TextField value={entryDraft} onChange={(e) => setEntryDraft(e.target.value)} onBlur={() => setStr("entry_country", entryDraft.trim() || "auto")} />
          </Field>
        </PanelSectionRow>
        <PanelSectionRow>
          <Field label={t("exitFingerprint")} description={t("exitFingerprintDesc")}>
            <TextField value={exitFpDraft} onChange={(e) => setExitFpDraft(e.target.value)} onBlur={() => setStr("exit_fingerprint", exitFpDraft.trim())} />
          </Field>
        </PanelSectionRow>
        {mode === "proxy" ? (
          <PanelSectionRow>
            <ToggleField label={t("systemProxy")} description={t("systemProxyDesc")} checked={!!status.system_proxy} disabled={!connected || proxyScope === "local"} onChange={(v) => run("proxy", () => setSystemProxy(v))} />
          </PanelSectionRow>
        ) : null}
        <PanelSectionRow><ToggleField label={t("lanShare")} description={t("lanShareDesc")} checked={!!settings.lan} onChange={(v) => setBool("lan", v)} /></PanelSectionRow>
        {settings.lan ? (
          <PanelSectionRow>
            <Field label={t("lanInterface")} description={t("lanInterfaceDesc")}>
              <TextField value={lanIfaceDraft} onChange={(e) => setLanIfaceDraft(e.target.value)} onBlur={() => setStr("lan_interface", lanIfaceDraft.trim())} />
            </Field>
          </PanelSectionRow>
        ) : null}
      </PanelSection>
    </>
  );

  // ===================== Tab: Bridges =====================
  const renderBridges = () => (
    <>
      <PanelSection title={t("bridgesSetup")}>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("scan", () => scanBridges(String(settings.bridge_type && settings.bridge_type !== "automatic" ? settings.bridge_type : "obfs4"), 200), t("scanStarted"))}>{t("scanBridges")}</ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow><ButtonItem layout="below" disabled={!!busy} onClick={() => run("upd-bridges", updateBridges, t("bridgesUpdated"))}>{t("updateBridges")}</ButtonItem></PanelSectionRow>
        <PanelSectionRow><ButtonItem layout="below" disabled={!!busy} onClick={() => run("deps", ensureDeps, t("depsChecked"))}>{t("ensureDeps")}</ButtonItem></PanelSectionRow>
      </PanelSection>
    </>
  );

  // ===================== Tab: OnionHop CLI =====================
  const renderCli = () => (
    <>
      <PanelSection title={t("programTitle")}>
        <PanelSectionRow>
          <div style={{ fontSize: 12, opacity: 0.75, lineHeight: 1.5 }}>
            {info.cli_found ? `CLI: ${info.cli_path}` : t("notFound")}
            {info.arch ? ` · ${info.arch}` : ""}
            {info.onionhop_data_dir ? <div>{t("dataDir")}: {info.onionhop_data_dir}</div> : null}
          </div>
        </PanelSectionRow>
        <PanelSectionRow>
          <Field label={t("cliPath")} description={t("cliPathDesc")}>
            <div style={{ display: "flex", gap: 6, width: "100%" }}>
              <TextField value={cliPathDraft} onChange={(e) => setCliPathDraft(e.target.value)} style={{ flex: 1 }} />
              <button
                onClick={async () => {
                  const chosen = await showFolderBrowser(t);
                  if (chosen) {
                    setCliPathDraft(chosen);
                    await setCliPath(chosen.trim());
                    await loadInfo();
                    toast("OnionDeck", t("pathSet"));
                  }
                }}
                style={{
                  padding: "6px 12px",
                  fontSize: 11,
                  background: "#3a3a3a",
                  color: "#ddd",
                  border: "1px solid #555",
                  borderRadius: 4,
                  cursor: "pointer",
                }}
              >
                <FaFolderOpen size={14} /> {t("browseFolders")}
              </button>
            </div>
          </Field>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={async () => {
            await setCliPath(cliPathDraft.trim());
            await loadInfo();
            toast("OnionDeck", t("pathSet"));
          }}>{t("saveDetect")}</ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("detect", async () => { const r = await detectCli(); await loadInfo(); return r; })}>{t("redetect")}</ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <Field label={t("cliTagLabel")} description={t("cliTagDesc")}>
            <TextField value={cliTagDraft} onChange={(e) => setCliTagDraft(e.target.value)} />
          </Field>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={cliInstallBusy || !!busy} onClick={doInstallCli}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, width: "100%" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }}>
                {cliInstallBusy ? <Spinner width={16} height={16} /> : <FaDownload />}
                <span>{cliInstallBusy ? t("cliInstalling") : t("installCli")}</span>
              </div>
              {cliInstallBusy && installProgress ? (
                <>
                  <div style={{ fontSize: 11, opacity: 0.85, textAlign: "center" }}>
                    {progressLabel(installProgress, t)}
                  </div>
                  <ProgressBar progress={installProgress} />
                </>
              ) : null}
            </div>
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>
    </>
  );

  // ===================== Tab: Snowflake =====================
  const renderSnowflake = () => (
    <>
      <PanelSection title={t("snowflakeTitle")}>
        <PanelSectionRow><div style={{ fontSize: 12, opacity: 0.75 }}>{t("snowflakeInfo")}</div></PanelSectionRow>
        <PanelSectionRow>
          <Field label={t("capacity")} description={t("capacityDesc")}>
            <TextField value={sfCapacity} mustBeNumeric onChange={(e) => setSfCapacity(e.target.value)} />
          </Field>
        </PanelSectionRow>
        <PanelSectionRow><ButtonItem layout="below" disabled={!!busy} onClick={() => run("sf-start", () => snowflakeStart(parseInt(sfCapacity || "0", 10) || 0), t("sfStarted"))}>{t("start")}</ButtonItem></PanelSectionRow>
        <PanelSectionRow><ButtonItem layout="below" disabled={!!busy} onClick={() => run("sf-stop", snowflakeStop, t("sfStopped"))}>{t("stop")}</ButtonItem></PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("sf-status", async () => {
            const r = await snowflakeStatus();
            toast("Snowflake", r.running ? t("serving") : t("notRunning"));
            return r;
          })}>{t("status")}</ButtonItem>
        </PanelSectionRow>
      </PanelSection>
    </>
  );

  // ===================== Tab: Updates =====================
  const renderUpdates = () => (
    <>
      <PanelSection title={t("updatesTitle")}>
        <PanelSectionRow>
          <div style={{ fontSize: 12, opacity: 0.8, lineHeight: 1.5 }}>
            <div>{t("currentVersion")}: {info.plugin_version ?? String(updateInfo?.current_version ?? "?")}</div>
            {updateInfo?.update_available ? (
              <div style={{ color: "#9fd39f" }}>
                {t("updateAvailable")}: {String(updateInfo.latest_version ?? "")}
              </div>
            ) : updateInfo?.ok ? (
              <div>{t("upToDate")}</div>
            ) : null}
            {updateMessage ? <div style={{ color: "#9fd39f" }}>{updateMessage}</div> : null}
          </div>
        </PanelSectionRow>
        {updateInfo?.update_available ? (
          <>
            {updateInfo.notes ? (
              <PanelSectionRow>
                <pre style={{ fontSize: 10, maxHeight: 120, overflow: "auto", whiteSpace: "pre-wrap", opacity: 0.75 }}>
                  {String(updateInfo.notes).slice(0, 1200)}
                </pre>
              </PanelSectionRow>
            ) : null}
            <PanelSectionRow>
              <ButtonItem layout="below" disabled={updateBusy || !!busy} onClick={doInstallUpdate}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, width: "100%" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }}>
                    {updateBusy ? <Spinner width={16} height={16} /> : <FaDownload />}
                    <span>{updateBusy ? t("installingUpdate") : `${t("installUpdate")} ${String(updateInfo.latest_version ?? "")}`}</span>
                  </div>
                  {updateBusy && installProgress && installProgress.phase !== "idle" ? (
                    <>
                      <div style={{ fontSize: 11, opacity: 0.85, textAlign: "center" }}>
                        {progressLabel(installProgress, t)}
                      </div>
                      <ProgressBar progress={installProgress} />
                    </>
                  ) : null}
                </div>
              </ButtonItem>
            </PanelSectionRow>
          </>
        ) : null}
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={updateBusy} onClick={checkUpdates}>
            {updateBusy && !updateInfo?.update_available ? t("checkingUpdates") : t("checkUpdates")}
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField
            label={t("showUpdateLog")}
            checked={showUpdateLog}
            onChange={(v) => { setShowUpdateLog(v); if (v) loadUpdateLog(); }}
          />
        </PanelSectionRow>
        {showUpdateLog ? (
          <PanelSectionRow>
            <pre style={{ fontSize: 10, maxHeight: 180, overflow: "auto", whiteSpace: "pre-wrap", background: "#111", color: "#ddd", padding: 8, borderRadius: 4, width: "100%" }}>
              {updateLogText || t("noOutput")}
            </pre>
          </PanelSectionRow>
        ) : null}
      </PanelSection>
    </>
  );

  // ===================== Tab: Logs =====================
  const renderLogs = () => (
    <>
      <PanelSection title={t("logsTitle")}>
        <PanelSectionRow><ToggleField label={t("showLog")} checked={showLogs} onChange={(v) => { setShowLogs(v); if (v) loadLogs(); }} /></PanelSectionRow>
        {showLogs ? (
          <>
            <PanelSectionRow><ButtonItem layout="below" onClick={loadLogs}>{t("refreshLog")}</ButtonItem></PanelSectionRow>
            <PanelSectionRow>
              <pre style={{ fontSize: 10, maxHeight: 240, overflow: "auto", whiteSpace: "pre-wrap", background: "#111", color: "#ddd", padding: 8, borderRadius: 4, width: "100%" }}>
                {logs.join("\n") || t("noOutput")}
              </pre>
            </PanelSectionRow>
          </>
        ) : null}
        <PanelSectionRow>
          <ToggleField
            label={t("diagnostics")}
            checked={showDiagnostics}
            onChange={(v) => { setShowDiagnostics(v); if (v) loadDiagnostics(); }}
          />
        </PanelSectionRow>
        {showDiagnostics ? (
          <PanelSectionRow>
            <pre style={{ fontSize: 10, maxHeight: 240, overflow: "auto", whiteSpace: "pre-wrap", background: "#111", color: "#ddd", padding: 8, borderRadius: 4, width: "100%" }}>
              {diagnostics ? JSON.stringify(diagnostics, null, 2) : "…"}
            </pre>
          </PanelSectionRow>
        ) : null}
      </PanelSection>
    </>
  );

  // ===================== Root =====================
  if (backendError) {
    return (
      <>
        <PanelSection title={t("errorTitle")}>
          <PanelSectionRow>
            <div style={{ color: "#ff9a9a", fontSize: 12, lineHeight: 1.4 }}>{backendError}</div>
          </PanelSectionRow>
        </PanelSection>
        <PanelSection title={t("appName")}>
          <PanelSectionRow>
            <DropdownItem label={t("language")} rgOptions={makeOpts(lang, [["en", "English", "English"], ["ru", "Russian", "Русский"]])} selectedOption={lang} onChange={(o) => changeLang(String(o.data) as Lang)} />
          </PanelSectionRow>
        </PanelSection>
      </>
    );
  }

  return (
    <>
      <PanelSection title={t("appName")}>
        <PanelSectionRow>
          <DropdownItem label={t("language")} rgOptions={makeOpts(lang, [["en", "English", "English"], ["ru", "Russian", "Русский"]])} selectedOption={lang} onChange={(o) => changeLang(String(o.data) as Lang)} />
        </PanelSectionRow>
      </PanelSection>

      {/* Tab bar */}
      <PanelSection title="">
        <PanelSectionRow>
          <div style={{ display: "flex", gap: 2, overflowX: "auto", padding: "4px 2px" }}>
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <div
                  key={tab.id}
                  onClick={() => goToTab(tab.id)}
                  style={{
                    flex: "0 0 auto",
                    padding: "6px 10px",
                    fontSize: 11,
                    fontWeight: active ? 700 : 400,
                    color: active ? "#fff" : "#aaa",
                    background: active ? "#3a3a3a" : "transparent",
                    border: active ? "1px solid #5fbf5f" : "1px solid #333",
                    borderRadius: 4,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  {tab.label}
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: 10, opacity: 0.5, marginTop: 4, padding: "0 2px" }}>{t("tabHint")}</div>
        </PanelSectionRow>
      </PanelSection>

      {/* Tab content */}

      {/* Tab content */}
      {/* Tab content */}
      {activeTab === "status" && renderStatus()}
      {activeTab === "connection" && renderConnection()}
      {activeTab === "bridges" && renderBridges()}
      {activeTab === "cli" && renderCli()}
      {activeTab === "snowflake" && renderSnowflake()}
      {activeTab === "updates" && renderUpdates()}
      {activeTab === "logs" && renderLogs()}
    </>
  );
}

export default definePlugin(() => ({
  name: "OnionDeck",
  titleView: <div className={staticClasses.Title}>OnionDeck</div>,
  content: <Content />,
  icon: <FaShip />,
  onDismount() {
    /* listeners removed in Content cleanup */
  },
}));
