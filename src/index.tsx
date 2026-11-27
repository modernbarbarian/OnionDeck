import { useCallback, useEffect, useState } from "react";
import {
  ButtonItem,
  DropdownItem,
  Field,
  PanelSection,
  PanelSectionRow,
  Spinner,
  ToggleField,
  TextField,
  staticClasses,
} from "@decky/ui";
import { addEventListener, removeEventListener, callable, definePlugin, toaster } from "@decky/api";
import { FaShip, FaSyncAlt, FaPowerOff, FaRandom, FaDownload } from "react-icons/fa";

// ---------------------------------------------------------------------------
// Backend callables (Python `Plugin` methods)
// ---------------------------------------------------------------------------

type AnyObj = Record<string, any>;

const getStatus = callable<[], AnyObj>("get_status");
const getSettings = callable<[], AnyObj>("get_settings");
const updateSettings = callable<[patch: AnyObj], AnyObj>("update_settings");
const getOnionhopInfo = callable<[], AnyObj>("get_onionhop_info");
const detectCli = callable<[], AnyObj>("detect_cli");
const setCliPath = callable<[path: string], AnyObj>("set_cli_path");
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
const installOnionhop = callable<[], AnyObj>("install_onionhop");
const testTorConnection = callable<[], AnyObj>("test_tor_connection");
const getLogs = callable<[limit?: number], string[]>("get_logs");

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

// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------

function Content() {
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
  const [logs, setLogs] = useState<string[]>([]);
  const [showLogs, setShowLogs] = useState(false);
  const [sfCapacity, setSfCapacity] = useState<string>("0");

  // ---- data loading ----
  const refresh = useCallback(async () => {
    try {
      const s = await getStatus();
      setStatus({ ...EMPTY_STATUS, ...(s as AnyObj) });
    } catch {
      /* noop */
    }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const s = await getSettings();
      setSettings(s);
      setExitDraft(String(s.exit_country ?? "auto"));
      setEntryDraft(String(s.entry_country ?? "auto"));
      setSniDraft(String(s.sni ?? ""));
      setLanIfaceDraft(String(s.lan_interface ?? ""));
      setExitFpDraft(String(s.exit_fingerprint ?? ""));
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
  }, []);

  useEffect(() => {
    refresh();
    loadSettings();
    loadInfo();
  }, [refresh, loadSettings, loadInfo]);

  useEffect(() => {
    const listener = (s: AnyObj) => setStatus({ ...EMPTY_STATUS, ...s });
    const l = addEventListener<[AnyObj]>("oniondeck_status", listener);
    return () => removeEventListener("oniondeck_status", l);
  }, []);

  // ---- settings ----
  const patch = useCallback(
    async (key: string, value: any) => {
      try {
        const s = await updateSettings({ [key]: value });
        setSettings(s);
      } catch {
        /* noop */
      }
    },
    [],
  );

  const setBool = (key: string, v: boolean) => patch(key, v);
  const setStr = (key: string, v: string) => patch(key, v);

  // ---- actions ----
  const run = useCallback(async (label: string, fn: () => Promise<any>, okMsg?: string) => {
    setBusy(label);
    try {
      const res = await fn();
      if (okMsg) toast("OnionDeck", okMsg);
      return res;
    } catch (e: any) {
      toast("OnionDeck error", e?.message ? String(e.message) : String(e));
      return null;
    } finally {
      setBusy(null);
      refresh();
    }
  }, [refresh]);

  const doConnect = () =>
    run("connect", () => connect(), "Connecting…").then((r) => {
      if (r && r.ok === false) toast("OnionHop", "Connection did not complete; see logs");
    });

  const loadLogs = async () => {
    try {
      setLogs(await getLogs(120));
    } catch {
      /* noop */
    }
  };

  const connected = status.connected;
  const engine = settings.engine ?? "auto";
  const mode = settings.mode ?? "proxy";
  const proxyScope = settings.proxy_scope ?? "local";
  const newnymSupported = engine !== "arti"; // Arti has no classic NEWNYM

  return (
    <>
      {/* ===================== Status ===================== */}
      <PanelSection title="OnionHop">
        <PanelSectionRow>
          <div style={{ display: "flex", alignItems: "center", gap: 8, width: "100%" }}>
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: 6,
                background: connected ? "#5fbf5f" : status.connecting ? "#e0b030" : "#888",
              }}
            />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>
                {connected ? "Connected" : status.connecting ? "Connecting…" : "Disconnected"}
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
            <div>
              Tor SOCKS: <code>{status.socks}</code> {status.socks_open ? "✓" : "✗"}
            </div>
            <div>
              Tor HTTP: <code>{status.http ?? "off"}</code> {status.http ? (status.http_open ? "✓" : "✗") : ""}
            </div>
            {status.tor_control_available ? (
              <div>
                Tor control: ✓ {status.tor_version ?? ""}{" "}
                {status.tor_bootstrap != null ? `· bootstrap ${status.tor_bootstrap}%` : ""}
              </div>
            ) : (
              <div>Tor control: {status.tor_control_error ? "n/a" : "…"}</div>
            )}
            {status.tor_control_available ? (
              <div>
                ↓ {fmtBytes(status.bytes_read)} · ↑ {fmtBytes(status.bytes_written)}
              </div>
            ) : null}
            <div>
              OnionHop CLI: {status.cli_running ? "running" : status.cli_found ? "found" : "not found"}
              {status.cli_version ? ` · ${status.cli_version}` : ""}
            </div>
          </div>
        </PanelSectionRow>

        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={connected ? () => run("disconnect", disconnect, "Disconnected") : doConnect}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }}>
              {connected ? <FaPowerOff /> : <FaShip />}
              {connected ? "Disconnect" : "Connect to Tor"}
            </div>
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            disabled={!!busy || !connected || !newnymSupported}
            onClick={() => run("newnym", newIdentity, "Requested a new Tor identity")}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }}>
              <FaRandom /> New Identity (new circuit)
            </div>
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("restart", restart, "Reconnecting…")}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }}>
              <FaSyncAlt /> Reconnect
            </div>
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            disabled={!!busy}
            onClick={() => run("test", async () => { const r = await testTorConnection(); toast("Tor test", r.ok ? "SOCKS5 CONNECT + control OK" : `check failed: socks=${r.socks_open} connect=${r.socks_connect}`); return r; })}
          >
            Test Tor connection
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      {/* ===================== Connection ===================== */}
      <PanelSection title="Connection">
        <PanelSectionRow>
          <ToggleField
            label="Smart Connect"
            description="Auto-pick the best route & bridges for your network"
            checked={!!settings.smart_connect}
            onChange={(v) => setBool("smart_connect", v)}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <DropdownItem
            label="Mode"
            rgOptions={MODES}
            selectedOption={mode}
            onChange={(o) => setStr("mode", String(o.data))}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <DropdownItem
            label="Tor engine"
            description="Arti has no NEWNYM; reconnect to rotate. ArtiHop = faster 2-hop."
            rgOptions={ENGINES}
            selectedOption={engine}
            onChange={(o) => setStr("engine", String(o.data))}
          />
        </PanelSectionRow>
        {mode === "proxy" ? (
          <PanelSectionRow>
            <DropdownItem
              label="Proxy scope"
              description="On Steam Deck 'local only' + Steam proxy settings is safest; TUN routes everything."
              rgOptions={PROXY_SCOPES}
              selectedOption={proxyScope}
              onChange={(o) => setStr("proxy_scope", String(o.data))}
            />
          </PanelSectionRow>
        ) : (
          <>
            <PanelSectionRow>
              <DropdownItem label="TUN stack" rgOptions={TUN_STACKS} selectedOption={settings.tun_stack ?? "gvisor"} onChange={(o) => setStr("tun_stack", String(o.data))} />
            </PanelSectionRow>
            <PanelSectionRow>
              <DropdownItem label="TUN core" rgOptions={TUN_CORES} selectedOption={settings.tun_core ?? "sing-box"} onChange={(o) => setStr("tun_core", String(o.data))} />
            </PanelSectionRow>
          </>
        )}
        <PanelSectionRow>
          <ToggleField label="Use bridges" description="For censored networks" checked={!!settings.bridges} onChange={(v) => setBool("bridges", v)} />
        </PanelSectionRow>
        {settings.bridges ? (
          <>
            <PanelSectionRow>
              <DropdownItem label="Bridge type" rgOptions={BRIDGE_TYPES} selectedOption={settings.bridge_type ?? "automatic"} onChange={(o) => setStr("bridge_type", String(o.data))} />
            </PanelSectionRow>
            <PanelSectionRow>
              <DropdownItem label="Bridge source" rgOptions={BRIDGE_SOURCES} selectedOption={settings.bridge_source ?? "auto"} onChange={(o) => setStr("bridge_source", String(o.data))} />
            </PanelSectionRow>
            <PanelSectionRow>
              <Field label="SNI / fronts" description="comma-separated hosts for snowflake/meek/webtunnel">
                <TextField value={sniDraft} onChange={(e) => { setSniDraft(e.target.value); }} onBlur={() => setStr("sni", sniDraft)} />
              </Field>
            </PanelSectionRow>
          </>
        ) : null}
        <PanelSectionRow>
          <DropdownItem label="DNS-over-Tor provider" rgOptions={DNS_PROVIDERS} selectedOption={settings.dns ?? "auto"} onChange={(o) => setStr("dns", String(o.data))} />
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField label="Full DNS-over-Tor (.onion DNS proxy)" description="needs admin" checked={!!settings.onion_dns_proxy} onChange={(v) => setBool("onion_dns_proxy", v)} />
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField label="Snowflake AMP fronting" checked={!!settings.snowflake_amp} onChange={(v) => setBool("snowflake_amp", v)} />
        </PanelSectionRow>

        {/* exit / entry */}
        <PanelSectionRow>
          <Field label="Exit country" description="'auto' or ISO code, e.g. de, us, nl. Applied live while connected.">
            <TextField
              value={exitDraft}
              onChange={(e) => setExitDraft(e.target.value)}
              onBlur={() => { const v = exitDraft.trim() || "auto"; setStr("exit_country", v); }}
            />
          </Field>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy || !connected} onClick={() => run("exit", () => setExitCountry(exitDraft.trim() || "auto"))}>
            Apply exit country now
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <Field label="Entry country" description="'auto' or ISO code. Classic engine; ignored with bridges.">
            <TextField value={entryDraft} onChange={(e) => setEntryDraft(e.target.value)} onBlur={() => setStr("entry_country", entryDraft.trim() || "auto")} />
          </Field>
        </PanelSectionRow>
        <PanelSectionRow>
          <Field label="Pinned exit relay (40-hex fingerprint)" description="optional, Classic engine">
            <TextField value={exitFpDraft} onChange={(e) => setExitFpDraft(e.target.value)} onBlur={() => setStr("exit_fingerprint", exitFpDraft.trim())} />
          </Field>
        </PanelSectionRow>

        {mode === "proxy" ? (
          <PanelSectionRow>
            <ToggleField
              label="System proxy" description="OnionHop sets the OS proxy while connected (Proxy mode, 'system' scope)."
              checked={!!status.system_proxy}
              disabled={!connected || proxyScope === "local"}
              onChange={(v) => run("proxy", () => setSystemProxy(v))}
            />
          </PanelSectionRow>
        ) : null}

        {/* LAN sharing */}
        <PanelSectionRow>
          <ToggleField label="Share proxy on LAN" description="listen on all interfaces" checked={!!settings.lan} onChange={(v) => setBool("lan", v)} />
        </PanelSectionRow>
        {settings.lan ? (
          <PanelSectionRow>
            <Field label="LAN interface" description="e.g. wlan0; empty = all">
              <TextField value={lanIfaceDraft} onChange={(e) => setLanIfaceDraft(e.target.value)} onBlur={() => setStr("lan_interface", lanIfaceDraft.trim())} />
            </Field>
          </PanelSectionRow>
        ) : null}
      </PanelSection>

      {/* ===================== Snowflake volunteer ===================== */}
      <PanelSection title="Volunteer as Snowflake proxy">
        <PanelSectionRow>
          <div style={{ fontSize: 12, opacity: 0.75 }}>
            Help censored users reach Tor. Independent of your own connection.
          </div>
        </PanelSectionRow>
        <PanelSectionRow>
          <Field label="Capacity" description="max concurrent clients; 0 = unlimited">
            <TextField value={sfCapacity} mustBeNumeric onChange={(e) => setSfCapacity(e.target.value)} />
          </Field>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("sf-start", () => snowflakeStart(parseInt(sfCapacity || "0", 10) || 0), "Snowflake proxy started")}>Start</ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("sf-stop", snowflakeStop, "Snowflake proxy stopped")}>Stop</ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("sf-status", async () => { const r = await snowflakeStatus(); toast("Snowflake", r.running ? "serving" : "not running"); return r; })}>Status</ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      {/* ===================== Bridges & deps ===================== */}
      <PanelSection title="Bridges & setup">
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("scan", () => scanBridges(String(settings.bridge_type && settings.bridge_type !== "automatic" ? settings.bridge_type : "obfs4"), 200), "Bridge scan started")}>
            Scan bridges
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("upd-bridges", updateBridges, "Bridges updated")}>Update bridges</ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("deps", ensureDeps, "Dependencies checked")}>Ensure Tor dependencies</ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      {/* ===================== OnionHop program ===================== */}
      <PanelSection title="OnionHop program">
        <PanelSectionRow>
          <div style={{ fontSize: 12, opacity: 0.75, lineHeight: 1.5 }}>
            {info.cli_found ? `CLI: ${info.cli_path}` : "OnionHopV3.Cli not found"}
            {info.arch ? ` · ${info.arch}` : ""}
            {info.onionhop_data_dir ? <div>data: {info.onionhop_data_dir}</div> : null}
          </div>
        </PanelSectionRow>
        <PanelSectionRow>
          <Field label="OnionHopV3.Cli path" description="leave empty to autodetect">
            <TextField value={cliPathDraft} onChange={(e) => setCliPathDraft(e.target.value)} />
          </Field>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={async () => { await setCliPath(cliPathDraft.trim()); await loadInfo(); toast("OnionDeck", "CLI path set"); }}>
            Save path & re-detect
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("detect", async () => { const r = await detectCli(); await loadInfo(); return r; })}>
            Re-detect OnionHop
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!!busy} onClick={() => run("install", installOnionhop, "OnionHop CLI install attempted").then(loadInfo)}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }}><FaDownload /> Install / update OnionHop CLI</div>
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      {/* ===================== Logs ===================== */}
      <PanelSection title="Logs">
        <PanelSectionRow>
          <ToggleField label="Show log" checked={showLogs} onChange={(v) => { setShowLogs(v); if (v) loadLogs(); }} />
        </PanelSectionRow>
        {showLogs ? (
          <>
            <PanelSectionRow>
              <ButtonItem layout="below" onClick={loadLogs}>Refresh log</ButtonItem>
            </PanelSectionRow>
            <PanelSectionRow>
              <pre style={{ fontSize: 10, maxHeight: 240, overflow: "auto", whiteSpace: "pre-wrap", background: "#111", color: "#ddd", padding: 8, borderRadius: 4, width: "100%" }}>
                {logs.join("\n") || "(no output)"}
              </pre>
            </PanelSectionRow>
          </>
        ) : null}
      </PanelSection>
    </>
  );
}

// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------

export default definePlugin(() => {
  return {
    name: "OnionDeck",
    titleView: <div className={staticClasses.Title}>OnionDeck</div>,
    content: <Content />,
    icon: <FaShip />,
    onDismount() {
      /* listeners removed in Content cleanup */
    },
  };
});
