const manifest = {"name":"OnionDeck"};
const API_VERSION = 2;
const internalAPIConnection = window.__DECKY_SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED_deckyLoaderAPIInit;
if (!internalAPIConnection) {
    throw new Error('[@decky/api]: Failed to connect to the loader as as the loader API was not initialized. This is likely a bug in Decky Loader.');
}
let api;
try {
    api = internalAPIConnection.connect(API_VERSION, manifest.name);
}
catch {
    api = internalAPIConnection.connect(1, manifest.name);
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version 1. Some features may not work.`);
}
if (api._version != API_VERSION) {
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version ${api._version}. Some features may not work.`);
}
const callable = api.callable;
const addEventListener = api.addEventListener;
const removeEventListener = api.removeEventListener;
const toaster = api.toaster;
const definePlugin = (fn) => {
    return (...args) => {
        return fn(...args);
    };
};

var DefaultContext = {
  color: undefined,
  size: undefined,
  className: undefined,
  style: undefined,
  attr: undefined
};
var IconContext = SP_REACT.createContext && /*#__PURE__*/SP_REACT.createContext(DefaultContext);

var _excluded = ["attr", "size", "title"];
function _objectWithoutProperties(e, t) { if (null == e) return {}; var o, r, i = _objectWithoutPropertiesLoose(e, t); if (Object.getOwnPropertySymbols) { var n = Object.getOwnPropertySymbols(e); for (r = 0; r < n.length; r++) o = n[r], -1 === t.indexOf(o) && {}.propertyIsEnumerable.call(e, o) && (i[o] = e[o]); } return i; }
function _objectWithoutPropertiesLoose(r, e) { if (null == r) return {}; var t = {}; for (var n in r) if ({}.hasOwnProperty.call(r, n)) { if (-1 !== e.indexOf(n)) continue; t[n] = r[n]; } return t; }
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), true).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
function Tree2Element(tree) {
  return tree && tree.map((node, i) => /*#__PURE__*/SP_REACT.createElement(node.tag, _objectSpread({
    key: i
  }, node.attr), Tree2Element(node.child)));
}
function GenIcon(data) {
  return props => /*#__PURE__*/SP_REACT.createElement(IconBase, _extends({
    attr: _objectSpread({}, data.attr)
  }, props), Tree2Element(data.child));
}
function IconBase(props) {
  var elem = conf => {
    var attr = props.attr,
      size = props.size,
      title = props.title,
      svgProps = _objectWithoutProperties(props, _excluded);
    var computedSize = size || conf.size || "1em";
    var className;
    if (conf.className) className = conf.className;
    if (props.className) className = (className ? className + " " : "") + props.className;
    return /*#__PURE__*/SP_REACT.createElement("svg", _extends({
      stroke: "currentColor",
      fill: "currentColor",
      strokeWidth: "0"
    }, conf.attr, attr, svgProps, {
      className: className,
      style: _objectSpread(_objectSpread({
        color: props.color || conf.color
      }, conf.style), props.style),
      height: computedSize,
      width: computedSize,
      xmlns: "http://www.w3.org/2000/svg"
    }), title && /*#__PURE__*/SP_REACT.createElement("title", null, title), props.children);
  };
  return IconContext !== undefined ? /*#__PURE__*/SP_REACT.createElement(IconContext.Consumer, null, conf => elem(conf)) : elem(DefaultContext);
}

// THIS FILE IS AUTO GENERATED
function FaSyncAlt (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M370.72 133.28C339.458 104.008 298.888 87.962 255.848 88c-77.458.068-144.328 53.178-162.791 126.85-1.344 5.363-6.122 9.15-11.651 9.15H24.103c-7.498 0-13.194-6.807-11.807-14.176C33.933 94.924 134.813 8 256 8c66.448 0 126.791 26.136 171.315 68.685L463.03 40.97C478.149 25.851 504 36.559 504 57.941V192c0 13.255-10.745 24-24 24H345.941c-21.382 0-32.09-25.851-16.971-40.971l41.75-41.749zM32 296h134.059c21.382 0 32.09 25.851 16.971 40.971l-41.75 41.75c31.262 29.273 71.835 45.319 114.876 45.28 77.418-.07 144.315-53.144 162.787-126.849 1.344-5.363 6.122-9.15 11.651-9.15h57.304c7.498 0 13.194 6.807 11.807 14.176C478.067 417.076 377.187 504 256 504c-66.448 0-126.791-26.136-171.315-68.685L48.97 471.03C33.851 486.149 8 475.441 8 454.059V320c0-13.255 10.745-24 24-24z"},"child":[]}]})(props);
}function FaShip (props) {
  return GenIcon({"attr":{"viewBox":"0 0 640 512"},"child":[{"tag":"path","attr":{"d":"M496.616 372.639l70.012-70.012c16.899-16.9 9.942-45.771-12.836-53.092L512 236.102V96c0-17.673-14.327-32-32-32h-64V24c0-13.255-10.745-24-24-24H248c-13.255 0-24 10.745-24 24v40h-64c-17.673 0-32 14.327-32 32v140.102l-41.792 13.433c-22.753 7.313-29.754 36.173-12.836 53.092l70.012 70.012C125.828 416.287 85.587 448 24 448c-13.255 0-24 10.745-24 24v16c0 13.255 10.745 24 24 24 61.023 0 107.499-20.61 143.258-59.396C181.677 487.432 216.021 512 256 512h128c39.979 0 74.323-24.568 88.742-59.396C508.495 491.384 554.968 512 616 512c13.255 0 24-10.745 24-24v-16c0-13.255-10.745-24-24-24-60.817 0-101.542-31.001-119.384-75.361zM192 128h256v87.531l-118.208-37.995a31.995 31.995 0 0 0-19.584 0L192 215.531V128z"},"child":[]}]})(props);
}function FaRandom (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M504.971 359.029c9.373 9.373 9.373 24.569 0 33.941l-80 79.984c-15.01 15.01-40.971 4.49-40.971-16.971V416h-58.785a12.004 12.004 0 0 1-8.773-3.812l-70.556-75.596 53.333-57.143L352 336h32v-39.981c0-21.438 25.943-31.998 40.971-16.971l80 79.981zM12 176h84l52.781 56.551 53.333-57.143-70.556-75.596A11.999 11.999 0 0 0 122.785 96H12c-6.627 0-12 5.373-12 12v56c0 6.627 5.373 12 12 12zm372 0v39.984c0 21.46 25.961 31.98 40.971 16.971l80-79.984c9.373-9.373 9.373-24.569 0-33.941l-80-79.981C409.943 24.021 384 34.582 384 56.019V96h-58.785a12.004 12.004 0 0 0-8.773 3.812L96 336H12c-6.627 0-12 5.373-12 12v56c0 6.627 5.373 12 12 12h110.785c3.326 0 6.503-1.381 8.773-3.812L352 176h32z"},"child":[]}]})(props);
}function FaPowerOff (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M400 54.1c63 45 104 118.6 104 201.9 0 136.8-110.8 247.7-247.5 248C120 504.3 8.2 393 8 256.4 7.9 173.1 48.9 99.3 111.8 54.2c11.7-8.3 28-4.8 35 7.7L162.6 90c5.9 10.5 3.1 23.8-6.6 31-41.5 30.8-68 79.6-68 134.9-.1 92.3 74.5 168.1 168 168.1 91.6 0 168.6-74.2 168-169.1-.3-51.8-24.7-101.8-68.1-134-9.7-7.2-12.4-20.5-6.5-30.9l15.8-28.1c7-12.4 23.2-16.1 34.8-7.8zM296 264V24c0-13.3-10.7-24-24-24h-32c-13.3 0-24 10.7-24 24v240c0 13.3 10.7 24 24 24h32c13.3 0 24-10.7 24-24z"},"child":[]}]})(props);
}function FaKey (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M512 176.001C512 273.203 433.202 352 336 352c-11.22 0-22.19-1.062-32.827-3.069l-24.012 27.014A23.999 23.999 0 0 1 261.223 384H224v40c0 13.255-10.745 24-24 24h-40v40c0 13.255-10.745 24-24 24H24c-13.255 0-24-10.745-24-24v-78.059c0-6.365 2.529-12.47 7.029-16.971l161.802-161.802C163.108 213.814 160 195.271 160 176 160 78.798 238.797.001 335.999 0 433.488-.001 512 78.511 512 176.001zM336 128c0 26.51 21.49 48 48 48s48-21.49 48-48-21.49-48-48-48-48 21.49-48 48z"},"child":[]}]})(props);
}function FaFolderOpen (props) {
  return GenIcon({"attr":{"viewBox":"0 0 576 512"},"child":[{"tag":"path","attr":{"d":"M572.694 292.093L500.27 416.248A63.997 63.997 0 0 1 444.989 448H45.025c-18.523 0-30.064-20.093-20.731-36.093l72.424-124.155A64 64 0 0 1 152 256h399.964c18.523 0 30.064 20.093 20.73 36.093zM152 224h328v-48c0-26.51-21.49-48-48-48H272l-64-64H48C21.49 64 0 85.49 0 112v278.046l69.077-118.418C86.214 242.25 117.989 224 152 224z"},"child":[]}]})(props);
}function FaDownload (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M216 0h80c13.3 0 24 10.7 24 24v168h87.7c17.8 0 26.7 21.5 14.1 34.1L269.7 378.3c-7.5 7.5-19.8 7.5-27.3 0L90.1 226.1c-12.6-12.6-3.7-34.1 14.1-34.1H192V24c0-13.3 10.7-24 24-24zm296 376v112c0 13.3-10.7 24-24 24H24c-13.3 0-24-10.7-24-24V376c0-13.3 10.7-24 24-24h146.7l49 49c20.1 20.1 52.5 20.1 72.6 0l49-49H488c13.3 0 24 10.7 24 24zm-124 88c0-11-9-20-20-20s-20 9-20 20 9 20 20 20 20-9 20-20zm64 0c0-11-9-20-20-20s-20 9-20 20 9 20 20 20 20-9 20-20z"},"child":[]}]})(props);
}

const getStatus = callable("get_status");
const getSettings = callable("get_settings");
const updateSettings = callable("update_settings");
const getOnionhopInfo = callable("get_onionhop_info");
const detectCli = callable("detect_cli");
const setCliPath = callable("set_cli_path");
const browseFolders = callable("browse_folders");
const connect = callable("connect");
const disconnect = callable("disconnect");
const restart = callable("restart");
const newIdentity = callable("new_identity");
const setExitCountry = callable("set_exit_country");
const setSystemProxy = callable("set_system_proxy");
const snowflakeStart = callable("snowflake_start");
const snowflakeStop = callable("snowflake_stop");
const snowflakeStatus = callable("snowflake_status");
const scanBridges = callable("scan_bridges");
const updateBridges = callable("update_bridges");
const ensureDeps = callable("ensure_deps");
const installOnionhop = callable("install_onionhop");
const testTorConnection = callable("test_tor_connection");
const getLogs = callable("get_logs");
const getSudoStatus = callable("get_sudo_status");
const setSudoPassword = callable("set_sudo_password");
const setBridgeSource = callable("set_bridge_source");
const getBridgesInfo = callable("get_bridges_info");
const updateVpnRussiaBridges = callable("update_vpn_russia_bridges");
const setCustomBridges = callable("set_custom_bridges");
const getUpdateInfo = callable("get_update_info");
const installUpdate = callable("install_update");
const getUpdateLog = callable("get_update_log");
const getDiagnostics = callable("get_diagnostics");
const getInstallProgress = callable("get_install_progress");
const EMPTY_STATUS = {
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
const TABS = [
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
const L = {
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
function showPasswordModal(t) {
    return new Promise((resolve) => {
        let value = "";
        let finished = false;
        let modal;
        const finish = (v) => {
            if (finished)
                return;
            finished = true;
            resolve(v);
        };
        const render = () => (SP_JSX.jsx(DFL.ConfirmModal, { strTitle: t("sudoTitle"), strDescription: SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 8 }, children: [SP_JSX.jsx("div", { children: t("sudoDesc") }), SP_JSX.jsx(DFL.TextField, { label: t("passwordLabel"), value: value, bIsPassword: true, onChange: (e) => {
                            value = e.target.value;
                            modal.Update(render());
                        } })] }), strOKButtonText: t("ok"), strCancelButtonText: t("cancel"), bDisableBackgroundDismiss: true, onOK: () => {
                finish(value);
                modal.Close();
            }, onCancel: () => {
                finish(null);
                modal.Close();
            } }));
        modal = DFL.showModal(render(), undefined, { strTitle: t("sudoTitle") });
        modal.ClosedPromise.then(() => finish(null));
    });
}
// ---------------------------------------------------------------------------
// Folder browser modal (replace typing paths)
// ---------------------------------------------------------------------------
function showFolderBrowser(t) {
    return new Promise((resolve) => {
        let finished = false;
        let modal;
        const currentPath = { value: "" };
        const entries = [];
        const parentPath = { value: "" };
        const finish = (v) => {
            if (finished)
                return;
            finished = true;
            resolve(v);
        };
        const loadFolder = async (path) => {
            try {
                const res = await browseFolders(path);
                if (res.ok) {
                    currentPath.value = res.path;
                    parentPath.value = res.parent ?? null;
                    entries.length = 0;
                    entries.push(...res.entries);
                }
                else {
                    currentPath.value = path;
                    entries.length = 0;
                }
            }
            catch {
                /* noop */
            }
            modal.Update(render());
        };
        const render = () => (SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 10, width: 440, maxHeight: 540, overflow: "hidden" }, children: [SP_JSX.jsx("div", { style: { fontWeight: 600 }, children: t("browseFolders") }), SP_JSX.jsxs("div", { style: { fontSize: 10, opacity: 0.75, wordBreak: "break-all", padding: 6, background: "#111", borderRadius: 4, border: "1px solid #333" }, children: [t("currentFolder"), ": ", currentPath.value || "(root)"] }), SP_JSX.jsxs("div", { style: { flex: 1, overflowY: "auto", maxHeight: 320, display: "flex", flexDirection: "column", gap: 2 }, children: [parentPath.value ? (SP_JSX.jsxs("div", { style: {
                                padding: 6,
                                background: "#222",
                                borderRadius: 4,
                                cursor: "pointer",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                            }, onClick: () => loadFolder(parentPath.value), children: [SP_JSX.jsxs("span", { children: ["\u2191 ", t("parentFolder")] }), SP_JSX.jsx("span", { style: { opacity: 0.5, fontSize: 10 }, children: parentPath.value })] })) : null, entries.map((entry) => (SP_JSX.jsxs("div", { style: {
                                padding: 6,
                                background: "#1a1a1a",
                                borderRadius: 4,
                                cursor: "pointer",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                            }, onClick: () => loadFolder(entry.path), children: [SP_JSX.jsxs("span", { children: ["\uD83D\uDCC1 ", entry.name] }), SP_JSX.jsx("span", { style: { opacity: 0.4, fontSize: 10 }, children: entry.is_dir ? "dir" : "file" })] }, entry.path))), entries.length === 0 && (SP_JSX.jsx("div", { style: { padding: 6, opacity: 0.6, fontSize: 11 }, children: "\u041D\u0435\u0442 \u0437\u0430\u043F\u0438\u0441\u0435\u0439 / No entries" }))] }), SP_JSX.jsxs("div", { style: { display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 4 }, children: [SP_JSX.jsx("button", { onClick: () => { finish(null); modal.Close(); }, style: {
                                padding: "6px 14px",
                                fontSize: 11,
                                background: "#333",
                                color: "#ddd",
                                border: "1px solid #555",
                                borderRadius: 4,
                                cursor: "pointer",
                            }, children: t("cancel") }), SP_JSX.jsx("button", { onClick: () => { finish(currentPath.value || null); modal.Close(); }, style: {
                                padding: "6px 14px",
                                fontSize: 11,
                                background: "#5fbf5f",
                                color: "#111",
                                border: "none",
                                borderRadius: 4,
                                cursor: "pointer",
                                fontWeight: 600,
                            }, children: t("selectFolder") })] })] }));
        modal = DFL.showModal(render(), undefined, { strTitle: t("browseFolders") });
        modal.ClosedPromise.then(() => finish(null));
        loadFolder("");
    });
}
function makeOpts(lang, items) {
    return items.map(([data, en, ru]) => ({ data, label: lang === "ru" ? ru : en }));
}
function fmtBytes(n) {
    if (n == null)
        return "—";
    const units = ["B", "KB", "MB", "GB", "TB"];
    let v = n;
    let u = 0;
    while (v >= 1024 && u < units.length - 1) {
        v /= 1024;
        u++;
    }
    return `${v.toFixed(u === 0 ? 0 : 1)} ${units[u]}`;
}
function toast(title, body) {
    try {
        toaster.toast({ title, body });
    }
    catch {
        /* noop */
    }
}
function describeError(res, t) {
    if (!res || typeof res !== "object")
        return String(res ?? "unknown error");
    const code = String(res.code || "").replace(/[^A-Za-z0-9_]/g, "");
    const key = `err_${code}`;
    const base = L[key] ? t(key) : "";
    const detail = res.error ? String(res.error) : "";
    if (base && detail)
        return `${base} (${detail.slice(0, 300)})`;
    return detail || base || "unknown error";
}
const PHASE_KEYS = {
    metadata: "phaseMetadata",
    download: "phaseDownload",
    verify: "phaseVerify",
    extract: "phaseExtract",
    deps: "phaseDeps",
    done: "phaseDone",
    error: "phaseError",
    update: "phaseUpdate",
};
function progressLabel(p, t) {
    if (!p)
        return "";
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
function ProgressBar({ progress }) {
    const total = Number(progress?.total || 0);
    const received = Number(progress?.received || 0);
    const pct = total > 0 ? Math.max(2, Math.min(100, Math.round((received / total) * 100))) : 0;
    return (SP_JSX.jsx("div", { style: { width: "100%", height: 4, background: "#333", borderRadius: 2, overflow: "hidden", marginTop: 3 }, children: SP_JSX.jsx("div", { style: { width: `${pct}%`, height: "100%", background: "#5fbf5f", transition: "width 0.2s" } }) }));
}
// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------
function Content() {
    const [lang, setLang] = SP_REACT.useState("ru");
    const t = SP_REACT.useCallback((key) => (L[key] ? L[key][lang === "ru" ? 1 : 0] : key), [lang]);
    const [status, setStatus] = SP_REACT.useState(EMPTY_STATUS);
    const [settings, setSettings] = SP_REACT.useState({});
    const [info, setInfo] = SP_REACT.useState({});
    const [busy, setBusy] = SP_REACT.useState(null);
    const [cliPathDraft, setCliPathDraft] = SP_REACT.useState("");
    const [exitDraft, setExitDraft] = SP_REACT.useState("auto");
    const [entryDraft, setEntryDraft] = SP_REACT.useState("auto");
    const [sniDraft, setSniDraft] = SP_REACT.useState("");
    const [lanIfaceDraft, setLanIfaceDraft] = SP_REACT.useState("");
    const [exitFpDraft, setExitFpDraft] = SP_REACT.useState("");
    const [customDraft, setCustomDraft] = SP_REACT.useState("");
    const [bridgeInfo, setBridgeInfo] = SP_REACT.useState({});
    const [logs, setLogs] = SP_REACT.useState([]);
    const [showLogs, setShowLogs] = SP_REACT.useState(false);
    const [sfCapacity, setSfCapacity] = SP_REACT.useState("0");
    const [sudoReady, setSudoReady] = SP_REACT.useState(false);
    const [isRoot, setIsRoot] = SP_REACT.useState(false);
    const [updateInfo, setUpdateInfo] = SP_REACT.useState(null);
    const [updateBusy, setUpdateBusy] = SP_REACT.useState(false);
    const [updateMessage, setUpdateMessage] = SP_REACT.useState("");
    const [showUpdateLog, setShowUpdateLog] = SP_REACT.useState(false);
    const [updateLogText, setUpdateLogText] = SP_REACT.useState("");
    const [showDiagnostics, setShowDiagnostics] = SP_REACT.useState(false);
    const [diagnostics, setDiagnostics] = SP_REACT.useState(null);
    const [backendError, setBackendError] = SP_REACT.useState("");
    const [installProgress, setInstallProgress] = SP_REACT.useState(null);
    const [cliInstallBusy, setCliInstallBusy] = SP_REACT.useState(false);
    const [cliTagDraft, setCliTagDraft] = SP_REACT.useState("");
    // ---- tabs ----
    const [activeTab, setActiveTab] = SP_REACT.useState("status");
    const tabRef = SP_REACT.useRef("status");
    const goToTab = (tab) => {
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
    SP_REACT.useEffect(() => {
        const onKey = (e) => {
            const k = e.key;
            if (k === "ArrowLeft" || k === "q" || k === "Q" || k === "LeftBracket") {
                e.preventDefault();
                prevTab();
            }
            else if (k === "ArrowRight" || k === "e" || k === "E" || k === "RightBracket") {
                e.preventDefault();
                nextTab();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);
    const lbPressed = SP_REACT.useRef(false);
    const rbPressed = SP_REACT.useRef(false);
    SP_REACT.useEffect(() => {
        let raf;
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
                if (!lb)
                    lbPressed.current = false;
                if (rb && !rbPressed.current) {
                    rbPressed.current = true;
                    nextTab();
                }
                if (!rb)
                    rbPressed.current = false;
            }
            raf = requestAnimationFrame(poll);
        };
        raf = requestAnimationFrame(poll);
        return () => cancelAnimationFrame(raf);
    }, []);
    // ---- data loading ----
    const refresh = SP_REACT.useCallback(async () => {
        try {
            const res = await getStatus();
            if (res && res.ok === false) {
                setBackendError(describeError(res, (k) => (L[k] ? L[k][0] : k)));
            }
            else {
                setBackendError("");
                setStatus({ ...EMPTY_STATUS, ...res });
            }
        }
        catch (e) {
            setBackendError(String(e?.message ?? e));
        }
    }, []);
    const loadBridgesInfo = SP_REACT.useCallback(async () => {
        try {
            setBridgeInfo(await getBridgesInfo());
        }
        catch {
            /* noop */
        }
    }, []);
    const loadSettings = SP_REACT.useCallback(async () => {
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
        }
        catch {
            /* noop */
        }
    }, []);
    const loadInfo = SP_REACT.useCallback(async () => {
        try {
            setInfo(await getOnionhopInfo());
        }
        catch {
            /* noop */
        }
        try {
            const s = await getSudoStatus();
            setIsRoot(!!s.is_root);
            setSudoReady(!!s.ready);
        }
        catch {
            /* noop */
        }
    }, []);
    SP_REACT.useEffect(() => {
        refresh();
        loadSettings();
        loadInfo();
        loadBridgesInfo();
    }, [refresh, loadSettings, loadInfo, loadBridgesInfo]);
    SP_REACT.useEffect(() => {
        const listener = (s) => setStatus({ ...EMPTY_STATUS, ...s });
        const l = addEventListener("oniondeck_status", listener);
        return () => removeEventListener("oniondeck_status", l);
    }, []);
    SP_REACT.useEffect(() => {
        const listener = (p) => setInstallProgress(p);
        const l = addEventListener("oniondeck_install_progress", listener);
        return () => removeEventListener("oniondeck_install_progress", l);
    }, []);
    // Pick up progress if the panel was opened mid-install.
    SP_REACT.useEffect(() => {
        getInstallProgress()
            .then((p) => setInstallProgress(p))
            .catch(() => { });
    }, []);
    // ---- settings ----
    const patch = SP_REACT.useCallback(async (key, value) => {
        try {
            setSettings(await updateSettings({ [key]: value }));
        }
        catch {
            /* noop */
        }
    }, []);
    const setBool = (key, v) => patch(key, v);
    const setStr = (key, v) => patch(key, v);
    const changeLang = async (next) => {
        setLang(next);
        await patch("language", next);
    };
    // ---- actions ----
    const run = SP_REACT.useCallback(async (label, fn, okMsg) => {
        setBusy(label);
        try {
            const res = await fn();
            if (res && typeof res === "object" && res.ok === false && res.error) {
                toast(t("errorTitle"), describeError(res, t));
                return res;
            }
            if (okMsg && !(res && res.ok === false && !res.error))
                toast("OnionDeck", okMsg);
            return res;
        }
        catch (e) {
            toast(t("errorTitle"), e?.message ? String(e.message) : String(e));
            return null;
        }
        finally {
            setBusy(null);
            refresh();
        }
    }, [refresh, t]);
    const doConnect = async () => {
        const mode = settings.mode ?? "proxy";
        if (mode === "tun" && !sudoReady && !isRoot) {
            const pw = await showPasswordModal(t);
            if (pw === null)
                return;
            const res = await run("sudo", () => setSudoPassword(pw));
            if (!res || !res.ok) {
                toast(t("errorTitle"), String(res?.note ?? "sudo"));
                return;
            }
            setSudoReady(true);
        }
        const res = await run("connect", () => connect(), t("connectingToast"));
        if (res && res.ok === false)
            toast("OnionHop", t("connectFail"));
    };
    const loadLogs = async () => {
        try {
            setLogs(await getLogs(120));
        }
        catch {
            /* noop */
        }
    };
    const doInstallCli = async () => {
        if (cliInstallBusy)
            return;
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
                if (p)
                    setInstallProgress(p);
            }
            else {
                toast("OnionDeck", `${t("cliInstalled")}${res?.version ? ` ${String(res.version)}` : ""}`);
                if (res?.fallback_tag) {
                    toast(t("errorTitle"), `Metadata unavailable; used fallback tag ${String(res.fallback_tag)}`);
                }
            }
            await loadInfo();
            await loadBridgesInfo();
        }
        catch (e) {
            const msg = String(e?.message ?? e);
            setBackendError(msg);
            toast(t("errorTitle"), msg);
        }
        finally {
            setCliInstallBusy(false);
            refresh();
        }
    };
    const confirmUpdate = () => new Promise((resolve) => {
        let modal;
        const render = () => (SP_JSX.jsx(DFL.ConfirmModal, { strTitle: t("updateConfirmTitle"), strDescription: t("updateConfirmDesc"), strOKButtonText: t("ok"), strCancelButtonText: t("cancel"), bDisableBackgroundDismiss: true, onOK: () => { resolve(true); modal.Close(); }, onCancel: () => { resolve(false); modal.Close(); } }));
        modal = DFL.showModal(render(), undefined, { strTitle: t("updateConfirmTitle") });
        modal.ClosedPromise.then(() => resolve(false));
    });
    const checkUpdates = async () => {
        setUpdateBusy(true);
        setUpdateMessage("");
        try {
            const res = await getUpdateInfo();
            setUpdateInfo(res);
            if (res && res.ok === false)
                toast(t("errorTitle"), describeError(res, t));
            else if (res && !res.update_available)
                toast("OnionDeck", t("updateNotAvailable"));
        }
        catch (e) {
            const msg = String(e?.message ?? e);
            setUpdateInfo({ ok: false, error: msg });
            toast(t("errorTitle"), msg);
        }
        finally {
            setUpdateBusy(false);
        }
    };
    const doInstallUpdate = async () => {
        if (!(await confirmUpdate()))
            return;
        setUpdateBusy(true);
        setUpdateMessage("");
        try {
            const res = await installUpdate();
            if (res && res.ok === false) {
                setUpdateInfo(res);
                toast(t("errorTitle"), describeError(res, t));
            }
            else if (res && res.updated) {
                const msg = t("updateRestart");
                setUpdateMessage(msg);
                toast("OnionDeck", msg);
            }
            else {
                toast("OnionDeck", t("updateNotAvailable"));
            }
        }
        catch (e) {
            const msg = String(e?.message ?? e);
            setUpdateMessage(msg);
            toast(t("errorTitle"), msg);
        }
        finally {
            setUpdateBusy(false);
        }
    };
    const loadUpdateLog = async () => {
        try {
            const res = await getUpdateLog();
            setUpdateLogText(res?.log ?? "");
        }
        catch (e) {
            setUpdateLogText(String(e?.message ?? e));
        }
    };
    const loadDiagnostics = async () => {
        try {
            setDiagnostics(await getDiagnostics());
        }
        catch (e) {
            setDiagnostics({ error: String(e?.message ?? e) });
        }
    };
    const changeBridgeSource = async (src) => {
        await setStr("bridge_source", src);
        const res = await run("bridgeSource", () => setBridgeSource(src));
        if (src === "vpn-russia" && res && !res.vpn_russia_count) {
            const upd = await run("vpn", () => updateVpnRussiaBridges(), t("vpnUpdated"));
            if (!upd || !upd.ok)
                toast("OnionDeck", t("vpnFailed"));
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
    const renderStatus = () => (SP_JSX.jsx(SP_JSX.Fragment, { children: SP_JSX.jsxs(DFL.PanelSection, { title: t("statusTitle"), children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, width: "100%" }, children: [SP_JSX.jsx("div", { style: { width: 12, height: 12, borderRadius: 6, background: connected ? "#5fbf5f" : status.connecting ? "#e0b030" : "#888" } }), SP_JSX.jsxs("div", { style: { flex: 1 }, children: [SP_JSX.jsx("div", { style: { fontWeight: 600 }, children: connected ? t("connected") : status.connecting ? t("connecting") : t("disconnected") }), SP_JSX.jsxs("div", { style: { fontSize: 12, opacity: 0.7 }, children: [status.connection_status, status.ip ? ` · IP ${status.ip}` : ""] })] }), busy ? SP_JSX.jsx(DFL.Spinner, { width: 18, height: 18 }) : null] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: 12, opacity: 0.8, lineHeight: 1.5 }, children: [SP_JSX.jsxs("div", { children: [SP_JSX.jsx("code", { children: t("torSocks") }), ": ", SP_JSX.jsx("code", { children: status.socks }), " ", status.socks_open ? "✓" : "✗"] }), SP_JSX.jsxs("div", { children: [SP_JSX.jsx("code", { children: t("torHttp") }), ": ", SP_JSX.jsx("code", { children: status.http ?? "off" }), " ", status.http ? (status.http_open ? "✓" : "✗") : ""] }), status.tor_control_available ? (SP_JSX.jsxs("div", { children: [t("torControl"), ": \u2713 ", status.tor_version ?? "", " ", status.tor_bootstrap != null ? `· ${t("bootstrap")} ${status.tor_bootstrap}%` : ""] })) : (SP_JSX.jsxs("div", { children: [t("torControl"), ": ", status.tor_control_error ? t("unavailable") : "…"] })), status.tor_control_available ? SP_JSX.jsxs("div", { children: ["\u2193 ", fmtBytes(status.bytes_read), " \u00B7 \u2191 ", fmtBytes(status.bytes_written)] }) : null, SP_JSX.jsxs("div", { children: [t("cli"), ": ", status.cli_running ? t("running") : status.cli_found ? t("found") : t("notFound"), status.cli_version ? ` · ${status.cli_version}` : ""] })] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: connected ? () => run("disconnect", disconnect, t("disconnectedToast")) : doConnect, children: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }, children: [connected ? SP_JSX.jsx(FaPowerOff, {}) : SP_JSX.jsx(FaShip, {}), connected ? t("disconnect") : t("connect")] }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy || !connected || !newnymSupported, onClick: () => run("newnym", newIdentity, t("identityToast")), children: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }, children: [SP_JSX.jsx(FaRandom, {}), " ", t("newIdentity")] }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("restart", restart, t("reconnectingToast")), children: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }, children: [SP_JSX.jsx(FaSyncAlt, {}), " ", t("reconnect")] }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("test", async () => {
                            const r = await testTorConnection();
                            toast("Tor", r.ok ? t("torTestOk") : `${t("torTestFail")}: socks=${r.socks_open} connect=${r.socks_connect}`);
                            return r;
                        }), children: t("testTor") }) })] }) }));
    // ===================== Tab: Connection =====================
    const renderConnection = () => (SP_JSX.jsx(SP_JSX.Fragment, { children: SP_JSX.jsxs(DFL.PanelSection, { title: t("connectionTitle"), children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: t("smartConnect"), description: t("smartConnectDesc"), checked: !!settings.smart_connect, onChange: (v) => setBool("smart_connect", v) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: t("mode"), rgOptions: makeOpts(lang, [
                            ["proxy", "Proxy mode (no admin)", "Прокси (без прав администратора)"],
                            ["tun", "TUN / VPN mode (all traffic)", "TUN / VPN (весь трафик)"],
                        ]), selectedOption: mode, onChange: (o) => setStr("mode", String(o.data)) }) }), mode === "tun" ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: 12, opacity: 0.75, display: "flex", alignItems: "center", gap: 8 }, children: [SP_JSX.jsx(FaKey, {}), " ", t("sudoNote"), " ", sudoReady || isRoot ? `✓ ${t("sudoReady")}` : ""] }) })) : null, mode === "tun" && sudoReady && !isRoot ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: async () => {
                            const pw = await showPasswordModal(t);
                            if (pw !== null) {
                                const r = await run("sudo", () => setSudoPassword(pw));
                                if (r?.ok)
                                    setSudoReady(true);
                            }
                        }, children: t("sudoChange") }) })) : null, SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: t("engine"), description: t("engineDesc"), rgOptions: makeOpts(lang, [
                            ["auto", "Auto (Smart Connect)", "Авто (умное подключение)"],
                            ["classic", "Classic (tor)", "Classic (tor)"],
                            ["arti", "Arti", "Arti"],
                            ["artihop", "ArtiHop (fast 2-hop)", "ArtiHop (быстрый 2-хоп)"],
                        ]), selectedOption: engine, onChange: (o) => setStr("engine", String(o.data)) }) }), mode === "proxy" ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: t("proxyScope"), description: t("proxyScopeDesc"), rgOptions: makeOpts(lang, [
                            ["local", "Local only", "Только локально"],
                            ["socks", "System SOCKS", "Системный SOCKS"],
                            ["system", "System proxy", "Системный прокси"],
                        ]), selectedOption: proxyScope, onChange: (o) => setStr("proxy_scope", String(o.data)) }) })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: t("tunStack"), rgOptions: makeOpts(lang, [
                                    ["gvisor", "gVisor (default)", "gVisor (по умолчанию)"],
                                    ["mixed", "Mixed", "Mixed"],
                                    ["system", "System", "System"],
                                ]), selectedOption: settings.tun_stack ?? "gvisor", onChange: (o) => setStr("tun_stack", String(o.data)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: t("tunCore"), rgOptions: makeOpts(lang, [["sing-box", "sing-box", "sing-box"], ["xray", "Xray", "Xray"]]), selectedOption: settings.tun_core ?? "sing-box", onChange: (o) => setStr("tun_core", String(o.data)) }) })] })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: t("bridges"), description: t("bridgesDesc"), checked: !!settings.bridges || customBridgeSource, disabled: customBridgeSource, onChange: (v) => setBool("bridges", v) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: t("bridgeSource"), rgOptions: makeOpts(lang, [
                            ["auto", "Auto", "Авто"],
                            ["online", "Online (Tor bridge service)", "Онлайн (служба мостов Tor)"],
                            ["collector", "OnionHop collector", "Коллектор OnionHop"],
                            ["offline", "Offline (bundled)", "Офлайн (встроенные)"],
                            ["vpn-russia", "VPN RUSSIA (igareck TOR-BRIDGES)", "VPN RUSSIA (igareck TOR-BRIDGES)"],
                            ["custom", "CUSTOM LIST (my bridges)", "CUSTOM LIST (мои мосты)"],
                        ]), selectedOption: bridgeSource, onChange: (o) => changeBridgeSource(String(o.data)) }) }), bridgeSource === "vpn-russia" ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: 12, opacity: 0.75 }, children: [t("vpnInfo"), SP_JSX.jsxs("div", { children: [t("bridgesLoaded"), ": ", vpnCount || t("bridgesNone")] })] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("vpn", () => updateVpnRussiaBridges(), t("vpnUpdated")).then(loadBridgesInfo), children: t("updateVpn") }) })] })) : null, bridgeSource === "custom" ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: 12, opacity: 0.75 }, children: [t("customInfo"), SP_JSX.jsxs("div", { children: [t("bridgesLoaded"), ": ", customCount] })] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: t("customLabel"), description: t("customInfo"), children: SP_JSX.jsx("textarea", { value: customDraft, rows: 8, spellCheck: false, onChange: (e) => setCustomDraft(e.target.value), style: { width: "100%", boxSizing: "border-box", background: "#111", color: "#ddd", border: "1px solid #444", borderRadius: 4, fontFamily: "monospace", fontSize: 11 } }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("custom", () => setCustomBridges(customDraft), `${t("savedBridges")}: ${customCount}`).then(loadBridgesInfo), children: t("saveCustom") }) })] })) : null, SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: t("bridgeType"), rgOptions: makeOpts(lang, [
                            ["automatic", "Automatic", "Автоматически"],
                            ["obfs4", "obfs4", "obfs4"],
                            ["snowflake", "Snowflake", "Snowflake"],
                            ["webtunnel", "WebTunnel", "WebTunnel"],
                            ["conjure", "Conjure", "Conjure"],
                            ["meek-azure", "meek-azure", "meek-azure"],
                            ["dnstt", "dnstt (DNS tunnel)", "dnstt (DNS-туннель)"],
                            ["vanilla", "vanilla", "vanilla"],
                            ["custom", "custom", "custom"],
                        ]), selectedOption: settings.bridge_type ?? "automatic", onChange: (o) => setStr("bridge_type", String(o.data)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: t("sniFronts"), description: t("sniDesc"), children: SP_JSX.jsx(DFL.TextField, { value: sniDraft, onChange: (e) => setSniDraft(e.target.value), onBlur: () => setStr("sni", sniDraft) }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: t("dnsProvider"), rgOptions: makeOpts(lang, [
                            ["auto", "Auto", "Авто"],
                            ["cloudflare", "Cloudflare", "Cloudflare"],
                            ["quad9", "Quad9", "Quad9"],
                            ["adguard", "AdGuard", "AdGuard"],
                            ["mullvad", "Mullvad", "Mullvad"],
                            ["opendns", "OpenDNS", "OpenDNS"],
                            ["google", "Google", "Google"],
                            ["custom", "Custom DoH", "Свой DoH"],
                        ]), selectedOption: settings.dns ?? "auto", onChange: (o) => setStr("dns", String(o.data)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: t("onionDns"), description: t("onionDnsDesc"), checked: !!settings.onion_dns_proxy, onChange: (v) => setBool("onion_dns_proxy", v) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: t("snowflakeAmp"), checked: !!settings.snowflake_amp, onChange: (v) => setBool("snowflake_amp", v) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: t("exitCountry"), description: t("exitCountryDesc"), children: SP_JSX.jsx(DFL.TextField, { value: exitDraft, onChange: (e) => setExitDraft(e.target.value), onBlur: () => { const v = exitDraft.trim() || "auto"; setStr("exit_country", v); } }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy || !connected, onClick: () => run("exit", () => setExitCountry(exitDraft.trim() || "auto")), children: t("applyExit") }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: t("entryCountry"), description: t("entryCountryDesc"), children: SP_JSX.jsx(DFL.TextField, { value: entryDraft, onChange: (e) => setEntryDraft(e.target.value), onBlur: () => setStr("entry_country", entryDraft.trim() || "auto") }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: t("exitFingerprint"), description: t("exitFingerprintDesc"), children: SP_JSX.jsx(DFL.TextField, { value: exitFpDraft, onChange: (e) => setExitFpDraft(e.target.value), onBlur: () => setStr("exit_fingerprint", exitFpDraft.trim()) }) }) }), mode === "proxy" ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: t("systemProxy"), description: t("systemProxyDesc"), checked: !!status.system_proxy, disabled: !connected || proxyScope === "local", onChange: (v) => run("proxy", () => setSystemProxy(v)) }) })) : null, SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: t("lanShare"), description: t("lanShareDesc"), checked: !!settings.lan, onChange: (v) => setBool("lan", v) }) }), settings.lan ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: t("lanInterface"), description: t("lanInterfaceDesc"), children: SP_JSX.jsx(DFL.TextField, { value: lanIfaceDraft, onChange: (e) => setLanIfaceDraft(e.target.value), onBlur: () => setStr("lan_interface", lanIfaceDraft.trim()) }) }) })) : null] }) }));
    // ===================== Tab: Bridges =====================
    const renderBridges = () => (SP_JSX.jsx(SP_JSX.Fragment, { children: SP_JSX.jsxs(DFL.PanelSection, { title: t("bridgesSetup"), children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("scan", () => scanBridges(String(settings.bridge_type && settings.bridge_type !== "automatic" ? settings.bridge_type : "obfs4"), 200), t("scanStarted")), children: t("scanBridges") }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("upd-bridges", updateBridges, t("bridgesUpdated")), children: t("updateBridges") }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("deps", ensureDeps, t("depsChecked")), children: t("ensureDeps") }) })] }) }));
    // ===================== Tab: OnionHop CLI =====================
    const renderCli = () => (SP_JSX.jsx(SP_JSX.Fragment, { children: SP_JSX.jsxs(DFL.PanelSection, { title: t("programTitle"), children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: 12, opacity: 0.75, lineHeight: 1.5 }, children: [info.cli_found ? `CLI: ${info.cli_path}` : t("notFound"), info.arch ? ` · ${info.arch}` : "", info.onionhop_data_dir ? SP_JSX.jsxs("div", { children: [t("dataDir"), ": ", info.onionhop_data_dir] }) : null] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: t("cliPath"), description: t("cliPathDesc"), children: SP_JSX.jsxs("div", { style: { display: "flex", gap: 6, width: "100%" }, children: [SP_JSX.jsx(DFL.TextField, { value: cliPathDraft, onChange: (e) => setCliPathDraft(e.target.value), style: { flex: 1 } }), SP_JSX.jsxs("button", { onClick: async () => {
                                        const chosen = await showFolderBrowser(t);
                                        if (chosen) {
                                            setCliPathDraft(chosen);
                                            await setCliPath(chosen.trim());
                                            await loadInfo();
                                            toast("OnionDeck", t("pathSet"));
                                        }
                                    }, style: {
                                        padding: "6px 12px",
                                        fontSize: 11,
                                        background: "#3a3a3a",
                                        color: "#ddd",
                                        border: "1px solid #555",
                                        borderRadius: 4,
                                        cursor: "pointer",
                                    }, children: [SP_JSX.jsx(FaFolderOpen, { size: 14 }), " ", t("browseFolders")] })] }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: async () => {
                            await setCliPath(cliPathDraft.trim());
                            await loadInfo();
                            toast("OnionDeck", t("pathSet"));
                        }, children: t("saveDetect") }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("detect", async () => { const r = await detectCli(); await loadInfo(); return r; }), children: t("redetect") }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: t("cliTagLabel"), description: t("cliTagDesc"), children: SP_JSX.jsx(DFL.TextField, { value: cliTagDraft, onChange: (e) => setCliTagDraft(e.target.value) }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: cliInstallBusy || !!busy, onClick: doInstallCli, children: SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 4, width: "100%" }, children: [SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }, children: [cliInstallBusy ? SP_JSX.jsx(DFL.Spinner, { width: 16, height: 16 }) : SP_JSX.jsx(FaDownload, {}), SP_JSX.jsx("span", { children: cliInstallBusy ? t("cliInstalling") : t("installCli") })] }), cliInstallBusy && installProgress ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("div", { style: { fontSize: 11, opacity: 0.85, textAlign: "center" }, children: progressLabel(installProgress, t) }), SP_JSX.jsx(ProgressBar, { progress: installProgress })] })) : null] }) }) })] }) }));
    // ===================== Tab: Snowflake =====================
    const renderSnowflake = () => (SP_JSX.jsx(SP_JSX.Fragment, { children: SP_JSX.jsxs(DFL.PanelSection, { title: t("snowflakeTitle"), children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: 12, opacity: 0.75 }, children: t("snowflakeInfo") }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: t("capacity"), description: t("capacityDesc"), children: SP_JSX.jsx(DFL.TextField, { value: sfCapacity, mustBeNumeric: true, onChange: (e) => setSfCapacity(e.target.value) }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("sf-start", () => snowflakeStart(parseInt(sfCapacity || "0", 10) || 0), t("sfStarted")), children: t("start") }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("sf-stop", snowflakeStop, t("sfStopped")), children: t("stop") }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("sf-status", async () => {
                            const r = await snowflakeStatus();
                            toast("Snowflake", r.running ? t("serving") : t("notRunning"));
                            return r;
                        }), children: t("status") }) })] }) }));
    // ===================== Tab: Updates =====================
    const renderUpdates = () => (SP_JSX.jsx(SP_JSX.Fragment, { children: SP_JSX.jsxs(DFL.PanelSection, { title: t("updatesTitle"), children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: 12, opacity: 0.8, lineHeight: 1.5 }, children: [SP_JSX.jsxs("div", { children: [t("currentVersion"), ": ", info.plugin_version ?? String(updateInfo?.current_version ?? "?")] }), updateInfo?.update_available ? (SP_JSX.jsxs("div", { style: { color: "#9fd39f" }, children: [t("updateAvailable"), ": ", String(updateInfo.latest_version ?? "")] })) : updateInfo?.ok ? (SP_JSX.jsx("div", { children: t("upToDate") })) : null, updateMessage ? SP_JSX.jsx("div", { style: { color: "#9fd39f" }, children: updateMessage }) : null] }) }), updateInfo?.update_available ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [updateInfo.notes ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("pre", { style: { fontSize: 10, maxHeight: 120, overflow: "auto", whiteSpace: "pre-wrap", opacity: 0.75 }, children: String(updateInfo.notes).slice(0, 1200) }) })) : null, SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: updateBusy || !!busy, onClick: doInstallUpdate, children: SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 4, width: "100%" }, children: [SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }, children: [updateBusy ? SP_JSX.jsx(DFL.Spinner, { width: 16, height: 16 }) : SP_JSX.jsx(FaDownload, {}), SP_JSX.jsx("span", { children: updateBusy ? t("installingUpdate") : `${t("installUpdate")} ${String(updateInfo.latest_version ?? "")}` })] }), updateBusy && installProgress && installProgress.phase !== "idle" ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("div", { style: { fontSize: 11, opacity: 0.85, textAlign: "center" }, children: progressLabel(installProgress, t) }), SP_JSX.jsx(ProgressBar, { progress: installProgress })] })) : null] }) }) })] })) : null, SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: updateBusy, onClick: checkUpdates, children: updateBusy && !updateInfo?.update_available ? t("checkingUpdates") : t("checkUpdates") }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: t("showUpdateLog"), checked: showUpdateLog, onChange: (v) => { setShowUpdateLog(v); if (v)
                            loadUpdateLog(); } }) }), showUpdateLog ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("pre", { style: { fontSize: 10, maxHeight: 180, overflow: "auto", whiteSpace: "pre-wrap", background: "#111", color: "#ddd", padding: 8, borderRadius: 4, width: "100%" }, children: updateLogText || t("noOutput") }) })) : null] }) }));
    // ===================== Tab: Logs =====================
    const renderLogs = () => (SP_JSX.jsx(SP_JSX.Fragment, { children: SP_JSX.jsxs(DFL.PanelSection, { title: t("logsTitle"), children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: t("showLog"), checked: showLogs, onChange: (v) => { setShowLogs(v); if (v)
                            loadLogs(); } }) }), showLogs ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: loadLogs, children: t("refreshLog") }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("pre", { style: { fontSize: 10, maxHeight: 240, overflow: "auto", whiteSpace: "pre-wrap", background: "#111", color: "#ddd", padding: 8, borderRadius: 4, width: "100%" }, children: logs.join("\n") || t("noOutput") }) })] })) : null, SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: t("diagnostics"), checked: showDiagnostics, onChange: (v) => { setShowDiagnostics(v); if (v)
                            loadDiagnostics(); } }) }), showDiagnostics ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("pre", { style: { fontSize: 10, maxHeight: 240, overflow: "auto", whiteSpace: "pre-wrap", background: "#111", color: "#ddd", padding: 8, borderRadius: 4, width: "100%" }, children: diagnostics ? JSON.stringify(diagnostics, null, 2) : "…" }) })) : null] }) }));
    // ===================== Root =====================
    if (backendError) {
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSection, { title: t("errorTitle"), children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { color: "#ff9a9a", fontSize: 12, lineHeight: 1.4 }, children: backendError }) }) }), SP_JSX.jsx(DFL.PanelSection, { title: t("appName"), children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: t("language"), rgOptions: makeOpts(lang, [["en", "English", "English"], ["ru", "Russian", "Русский"]]), selectedOption: lang, onChange: (o) => changeLang(String(o.data)) }) }) })] }));
    }
    return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSection, { title: t("appName"), children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: t("language"), rgOptions: makeOpts(lang, [["en", "English", "English"], ["ru", "Russian", "Русский"]]), selectedOption: lang, onChange: (o) => changeLang(String(o.data)) }) }) }), SP_JSX.jsx(DFL.PanelSection, { title: "", children: SP_JSX.jsxs(DFL.PanelSectionRow, { children: [SP_JSX.jsx("div", { style: { display: "flex", gap: 2, overflowX: "auto", padding: "4px 2px" }, children: TABS.map((tab) => {
                                const active = activeTab === tab.id;
                                return (SP_JSX.jsx("div", { onClick: () => goToTab(tab.id), style: {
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
                                    }, children: tab.label }, tab.id));
                            }) }), SP_JSX.jsx("div", { style: { fontSize: 10, opacity: 0.5, marginTop: 4, padding: "0 2px" }, children: t("tabHint") })] }) }), activeTab === "status" && renderStatus(), activeTab === "connection" && renderConnection(), activeTab === "bridges" && renderBridges(), activeTab === "cli" && renderCli(), activeTab === "snowflake" && renderSnowflake(), activeTab === "updates" && renderUpdates(), activeTab === "logs" && renderLogs()] }));
}
var index = definePlugin(() => ({
    name: "OnionDeck",
    titleView: SP_JSX.jsx("div", { className: DFL.staticClasses.Title, children: "OnionDeck" }),
    content: SP_JSX.jsx(Content, {}),
    icon: SP_JSX.jsx(FaShip, {}),
    onDismount() {
        /* listeners removed in Content cleanup */
    },
}));

export { index as default };
//# sourceMappingURL=index.js.map
