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
}function FaDownload (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M216 0h80c13.3 0 24 10.7 24 24v168h87.7c17.8 0 26.7 21.5 14.1 34.1L269.7 378.3c-7.5 7.5-19.8 7.5-27.3 0L90.1 226.1c-12.6-12.6-3.7-34.1 14.1-34.1H192V24c0-13.3 10.7-24 24-24zm296 376v112c0 13.3-10.7 24-24 24H24c-13.3 0-24-10.7-24-24V376c0-13.3 10.7-24 24-24h146.7l49 49c20.1 20.1 52.5 20.1 72.6 0l49-49H488c13.3 0 24 10.7 24 24zm-124 88c0-11-9-20-20-20s-20 9-20 20 9 20 20 20 20-9 20-20zm64 0c0-11-9-20-20-20s-20 9-20 20 9 20 20 20 20-9 20-20z"},"child":[]}]})(props);
}

const getStatus = callable("get_status");
const getSettings = callable("get_settings");
const updateSettings = callable("update_settings");
const getOnionhopInfo = callable("get_onionhop_info");
const detectCli = callable("detect_cli");
const setCliPath = callable("set_cli_path");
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
// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------
const ENGINES = [
    { data: "auto", label: "Auto (Smart Connect)" },
    { data: "classic", label: "Classic (tor)" },
    { data: "arti", label: "Arti" },
    { data: "artihop", label: "ArtiHop (fast 2-hop)" },
];
const MODES = [
    { data: "proxy", label: "Proxy mode (no admin)" },
    { data: "tun", label: "TUN / VPN mode (admin, all traffic)" },
];
const PROXY_SCOPES = [
    { data: "local", label: "Local only — don't touch system proxy" },
    { data: "socks", label: "System SOCKS for browsers/.onion" },
    { data: "system", label: "System-wide proxy" },
];
const BRIDGE_TYPES = [
    { data: "automatic", label: "Automatic" },
    { data: "obfs4", label: "obfs4" },
    { data: "snowflake", label: "Snowflake" },
    { data: "webtunnel", label: "WebTunnel" },
    { data: "conjure", label: "Conjure" },
    { data: "meek-azure", label: "meek-azure" },
    { data: "dnstt", label: "dnstt (DNS tunnel)" },
    { data: "vanilla", label: "vanilla" },
    { data: "custom", label: "custom (saved lines)" },
];
const BRIDGE_SOURCES = [
    { data: "auto", label: "Auto" },
    { data: "online", label: "Online (Tor bridge service)" },
    { data: "collector", label: "OnionHop Bridges Collector" },
    { data: "offline", label: "Offline (bundled)" },
    { data: "custom", label: "Custom list" },
];
const DNS_PROVIDERS = [
    { data: "auto", label: "Auto" },
    { data: "cloudflare", label: "Cloudflare" },
    { data: "quad9", label: "Quad9" },
    { data: "adguard", label: "AdGuard" },
    { data: "mullvad", label: "Mullvad" },
    { data: "opendns", label: "OpenDNS" },
    { data: "google", label: "Google" },
    { data: "custom", label: "Custom DoH" },
];
const TUN_STACKS = [
    { data: "gvisor", label: "gVisor (default on Linux)" },
    { data: "mixed", label: "Mixed" },
    { data: "system", label: "System" },
];
const TUN_CORES = [
    { data: "sing-box", label: "sing-box" },
    { data: "xray", label: "Xray" },
];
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
// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------
function Content() {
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
    const [logs, setLogs] = SP_REACT.useState([]);
    const [showLogs, setShowLogs] = SP_REACT.useState(false);
    const [sfCapacity, setSfCapacity] = SP_REACT.useState("0");
    // ---- data loading ----
    const refresh = SP_REACT.useCallback(async () => {
        try {
            const s = await getStatus();
            setStatus({ ...EMPTY_STATUS, ...s });
        }
        catch {
            /* noop */
        }
    }, []);
    const loadSettings = SP_REACT.useCallback(async () => {
        try {
            const s = await getSettings();
            setSettings(s);
            setExitDraft(String(s.exit_country ?? "auto"));
            setEntryDraft(String(s.entry_country ?? "auto"));
            setSniDraft(String(s.sni ?? ""));
            setLanIfaceDraft(String(s.lan_interface ?? ""));
            setExitFpDraft(String(s.exit_fingerprint ?? ""));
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
    }, []);
    SP_REACT.useEffect(() => {
        refresh();
        loadSettings();
        loadInfo();
    }, [refresh, loadSettings, loadInfo]);
    SP_REACT.useEffect(() => {
        const listener = (s) => setStatus({ ...EMPTY_STATUS, ...s });
        const l = addEventListener("oniondeck_status", listener);
        return () => removeEventListener("oniondeck_status", l);
    }, []);
    // ---- settings ----
    const patch = SP_REACT.useCallback(async (key, value) => {
        try {
            const s = await updateSettings({ [key]: value });
            setSettings(s);
        }
        catch {
            /* noop */
        }
    }, []);
    const setBool = (key, v) => patch(key, v);
    const setStr = (key, v) => patch(key, v);
    // ---- actions ----
    const run = SP_REACT.useCallback(async (label, fn, okMsg) => {
        setBusy(label);
        try {
            const res = await fn();
            if (okMsg)
                toast("OnionDeck", okMsg);
            return res;
        }
        catch (e) {
            toast("OnionDeck error", e?.message ? String(e.message) : String(e));
            return null;
        }
        finally {
            setBusy(null);
            refresh();
        }
    }, [refresh]);
    const doConnect = () => run("connect", () => connect(), "Connecting…").then((r) => {
        if (r && r.ok === false)
            toast("OnionHop", "Connection did not complete; see logs");
    });
    const loadLogs = async () => {
        try {
            setLogs(await getLogs(120));
        }
        catch {
            /* noop */
        }
    };
    const connected = status.connected;
    const engine = settings.engine ?? "auto";
    const mode = settings.mode ?? "proxy";
    const proxyScope = settings.proxy_scope ?? "local";
    const newnymSupported = engine !== "arti"; // Arti has no classic NEWNYM
    return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsxs(DFL.PanelSection, { title: "OnionHop", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, width: "100%" }, children: [SP_JSX.jsx("div", { style: {
                                        width: 12,
                                        height: 12,
                                        borderRadius: 6,
                                        background: connected ? "#5fbf5f" : status.connecting ? "#e0b030" : "#888",
                                    } }), SP_JSX.jsxs("div", { style: { flex: 1 }, children: [SP_JSX.jsx("div", { style: { fontWeight: 600 }, children: connected ? "Connected" : status.connecting ? "Connecting…" : "Disconnected" }), SP_JSX.jsxs("div", { style: { fontSize: 12, opacity: 0.7 }, children: [status.connection_status, status.ip ? ` · IP ${status.ip}` : ""] })] }), busy ? SP_JSX.jsx(DFL.Spinner, { width: 18, height: 18 }) : null] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: 12, opacity: 0.8, lineHeight: 1.5 }, children: [SP_JSX.jsxs("div", { children: ["Tor SOCKS: ", SP_JSX.jsx("code", { children: status.socks }), " ", status.socks_open ? "✓" : "✗"] }), SP_JSX.jsxs("div", { children: ["Tor HTTP: ", SP_JSX.jsx("code", { children: status.http ?? "off" }), " ", status.http ? (status.http_open ? "✓" : "✗") : ""] }), status.tor_control_available ? (SP_JSX.jsxs("div", { children: ["Tor control: \u2713 ", status.tor_version ?? "", " ", status.tor_bootstrap != null ? `· bootstrap ${status.tor_bootstrap}%` : ""] })) : (SP_JSX.jsxs("div", { children: ["Tor control: ", status.tor_control_error ? "n/a" : "…"] })), status.tor_control_available ? (SP_JSX.jsxs("div", { children: ["\u2193 ", fmtBytes(status.bytes_read), " \u00B7 \u2191 ", fmtBytes(status.bytes_written)] })) : null, SP_JSX.jsxs("div", { children: ["OnionHop CLI: ", status.cli_running ? "running" : status.cli_found ? "found" : "not found", status.cli_version ? ` · ${status.cli_version}` : ""] })] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: connected ? () => run("disconnect", disconnect, "Disconnected") : doConnect, children: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }, children: [connected ? SP_JSX.jsx(FaPowerOff, {}) : SP_JSX.jsx(FaShip, {}), connected ? "Disconnect" : "Connect to Tor"] }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy || !connected || !newnymSupported, onClick: () => run("newnym", newIdentity, "Requested a new Tor identity"), children: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }, children: [SP_JSX.jsx(FaRandom, {}), " New Identity (new circuit)"] }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("restart", restart, "Reconnecting…"), children: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }, children: [SP_JSX.jsx(FaSyncAlt, {}), " Reconnect"] }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("test", async () => { const r = await testTorConnection(); toast("Tor test", r.ok ? "SOCKS5 CONNECT + control OK" : `check failed: socks=${r.socks_open} connect=${r.socks_connect}`); return r; }), children: "Test Tor connection" }) })] }), SP_JSX.jsxs(DFL.PanelSection, { title: "Connection", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Smart Connect", description: "Auto-pick the best route & bridges for your network", checked: !!settings.smart_connect, onChange: (v) => setBool("smart_connect", v) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Mode", rgOptions: MODES, selectedOption: mode, onChange: (o) => setStr("mode", String(o.data)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Tor engine", description: "Arti has no NEWNYM; reconnect to rotate. ArtiHop = faster 2-hop.", rgOptions: ENGINES, selectedOption: engine, onChange: (o) => setStr("engine", String(o.data)) }) }), mode === "proxy" ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Proxy scope", description: "On Steam Deck 'local only' + Steam proxy settings is safest; TUN routes everything.", rgOptions: PROXY_SCOPES, selectedOption: proxyScope, onChange: (o) => setStr("proxy_scope", String(o.data)) }) })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "TUN stack", rgOptions: TUN_STACKS, selectedOption: settings.tun_stack ?? "gvisor", onChange: (o) => setStr("tun_stack", String(o.data)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "TUN core", rgOptions: TUN_CORES, selectedOption: settings.tun_core ?? "sing-box", onChange: (o) => setStr("tun_core", String(o.data)) }) })] })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Use bridges", description: "For censored networks", checked: !!settings.bridges, onChange: (v) => setBool("bridges", v) }) }), settings.bridges ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Bridge type", rgOptions: BRIDGE_TYPES, selectedOption: settings.bridge_type ?? "automatic", onChange: (o) => setStr("bridge_type", String(o.data)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Bridge source", rgOptions: BRIDGE_SOURCES, selectedOption: settings.bridge_source ?? "auto", onChange: (o) => setStr("bridge_source", String(o.data)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "SNI / fronts", description: "comma-separated hosts for snowflake/meek/webtunnel", children: SP_JSX.jsx(DFL.TextField, { value: sniDraft, onChange: (e) => { setSniDraft(e.target.value); }, onBlur: () => setStr("sni", sniDraft) }) }) })] })) : null, SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "DNS-over-Tor provider", rgOptions: DNS_PROVIDERS, selectedOption: settings.dns ?? "auto", onChange: (o) => setStr("dns", String(o.data)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Full DNS-over-Tor (.onion DNS proxy)", description: "needs admin", checked: !!settings.onion_dns_proxy, onChange: (v) => setBool("onion_dns_proxy", v) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Snowflake AMP fronting", checked: !!settings.snowflake_amp, onChange: (v) => setBool("snowflake_amp", v) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Exit country", description: "'auto' or ISO code, e.g. de, us, nl. Applied live while connected.", children: SP_JSX.jsx(DFL.TextField, { value: exitDraft, onChange: (e) => setExitDraft(e.target.value), onBlur: () => { const v = exitDraft.trim() || "auto"; setStr("exit_country", v); } }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy || !connected, onClick: () => run("exit", () => setExitCountry(exitDraft.trim() || "auto")), children: "Apply exit country now" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Entry country", description: "'auto' or ISO code. Classic engine; ignored with bridges.", children: SP_JSX.jsx(DFL.TextField, { value: entryDraft, onChange: (e) => setEntryDraft(e.target.value), onBlur: () => setStr("entry_country", entryDraft.trim() || "auto") }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Pinned exit relay (40-hex fingerprint)", description: "optional, Classic engine", children: SP_JSX.jsx(DFL.TextField, { value: exitFpDraft, onChange: (e) => setExitFpDraft(e.target.value), onBlur: () => setStr("exit_fingerprint", exitFpDraft.trim()) }) }) }), mode === "proxy" ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "System proxy", description: "OnionHop sets the OS proxy while connected (Proxy mode, 'system' scope).", checked: !!status.system_proxy, disabled: !connected || proxyScope === "local", onChange: (v) => run("proxy", () => setSystemProxy(v)) }) })) : null, SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Share proxy on LAN", description: "listen on all interfaces", checked: !!settings.lan, onChange: (v) => setBool("lan", v) }) }), settings.lan ? (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "LAN interface", description: "e.g. wlan0; empty = all", children: SP_JSX.jsx(DFL.TextField, { value: lanIfaceDraft, onChange: (e) => setLanIfaceDraft(e.target.value), onBlur: () => setStr("lan_interface", lanIfaceDraft.trim()) }) }) })) : null] }), SP_JSX.jsxs(DFL.PanelSection, { title: "Volunteer as Snowflake proxy", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: 12, opacity: 0.75 }, children: "Help censored users reach Tor. Independent of your own connection." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Capacity", description: "max concurrent clients; 0 = unlimited", children: SP_JSX.jsx(DFL.TextField, { value: sfCapacity, mustBeNumeric: true, onChange: (e) => setSfCapacity(e.target.value) }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("sf-start", () => snowflakeStart(parseInt(sfCapacity || "0", 10) || 0), "Snowflake proxy started"), children: "Start" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("sf-stop", snowflakeStop, "Snowflake proxy stopped"), children: "Stop" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("sf-status", async () => { const r = await snowflakeStatus(); toast("Snowflake", r.running ? "serving" : "not running"); return r; }), children: "Status" }) })] }), SP_JSX.jsxs(DFL.PanelSection, { title: "Bridges & setup", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("scan", () => scanBridges(String(settings.bridge_type && settings.bridge_type !== "automatic" ? settings.bridge_type : "obfs4"), 200), "Bridge scan started"), children: "Scan bridges" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("upd-bridges", updateBridges, "Bridges updated"), children: "Update bridges" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("deps", ensureDeps, "Dependencies checked"), children: "Ensure Tor dependencies" }) })] }), SP_JSX.jsxs(DFL.PanelSection, { title: "OnionHop program", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: 12, opacity: 0.75, lineHeight: 1.5 }, children: [info.cli_found ? `CLI: ${info.cli_path}` : "OnionHopV3.Cli not found", info.arch ? ` · ${info.arch}` : "", info.onionhop_data_dir ? SP_JSX.jsxs("div", { children: ["data: ", info.onionhop_data_dir] }) : null] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "OnionHopV3.Cli path", description: "leave empty to autodetect", children: SP_JSX.jsx(DFL.TextField, { value: cliPathDraft, onChange: (e) => setCliPathDraft(e.target.value) }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: async () => { await setCliPath(cliPathDraft.trim()); await loadInfo(); toast("OnionDeck", "CLI path set"); }, children: "Save path & re-detect" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("detect", async () => { const r = await detectCli(); await loadInfo(); return r; }), children: "Re-detect OnionHop" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: !!busy, onClick: () => run("install", installOnionhop, "OnionHop CLI install attempted").then(loadInfo), children: SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }, children: [SP_JSX.jsx(FaDownload, {}), " Install / update OnionHop CLI"] }) }) })] }), SP_JSX.jsxs(DFL.PanelSection, { title: "Logs", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Show log", checked: showLogs, onChange: (v) => { setShowLogs(v); if (v)
                                loadLogs(); } }) }), showLogs ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: loadLogs, children: "Refresh log" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("pre", { style: { fontSize: 10, maxHeight: 240, overflow: "auto", whiteSpace: "pre-wrap", background: "#111", color: "#ddd", padding: 8, borderRadius: 4, width: "100%" }, children: logs.join("\n") || "(no output)" }) })] })) : null] })] }));
}
// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------
var index = definePlugin(() => {
    return {
        name: "OnionDeck",
        titleView: SP_JSX.jsx("div", { className: DFL.staticClasses.Title, children: "OnionDeck" }),
        content: SP_JSX.jsx(Content, {}),
        icon: SP_JSX.jsx(FaShip, {}),
        onDismount() {
            /* listeners removed in Content cleanup */
        },
    };
});

export { index as default };
//# sourceMappingURL=index.js.map
