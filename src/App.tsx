import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Activity, ArrowRight, BatteryCharging, CheckCircle2, Cpu, HardDrive, LayoutDashboard, LoaderCircle, RefreshCw, ShieldCheck, Smartphone, Usb, AlertTriangle } from "lucide-react";

type AndroidDevice = { serial: string; state: string; model: string | null; manufacturer: string | null; androidVersion: string | null; sdkVersion: string | null; product: string | null };
type DeviceScanResult = { adbAvailable: boolean; adbVersion: string | null; devices: AndroidDevice[]; message: string };
type DeviceDiagnostics = {
  serial: string; model: string | null; manufacturer: string | null; androidVersion: string | null;
  sdkVersion: string | null; deviceName: string | null; hardware: string | null;
  battery: { levelPercent: number | null; status: string | null; health: string | null; temperatureC: number | null; voltageMv: number | null; plugged: string | null };
  storage: { filesystem: string | null; totalBytes: number | null; usedBytes: number | null; availableBytes: number | null; usedPercent: number | null };
  notes: string[];
};

const nav = [["Overview", LayoutDashboard], ["Device diagnostics", Activity]] as const;
const formatBytes = (value: number | null) => value === null ? "Unavailable" : value >= 1_073_741_824 ? `${(value / 1_073_741_824).toFixed(1)} GB` : `${(value / 1_048_576).toFixed(0)} MB`;

export default function App() {
  const [active, setActive] = useState("Overview");
  const [devices, setDevices] = useState<AndroidDevice[]>([]);
  const [adbAvailable, setAdbAvailable] = useState<boolean | null>(null);
  const [scanning, setScanning] = useState(false);
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnostic, setDiagnostic] = useState<DeviceDiagnostics | null>(null);
  const [message, setMessage] = useState("Connect an Android device with USB debugging enabled to begin.");
  const [error, setError] = useState("");

  async function scanDevices() {
    setScanning(true); setError(""); setMessage("Checking ADB and connected devices…");
    try {
      const result = await invoke<DeviceScanResult>("scan_android_devices");
      setDevices(result.devices); setAdbAvailable(result.adbAvailable); setMessage(result.message);
      setDiagnostic(null);
    } catch (e) { setError(String(e)); setMessage("Device discovery could not run in this environment."); }
    finally { setScanning(false); }
  }

  async function runDiagnostics(serial: string) {
    setDiagnosing(true); setError(""); setDiagnostic(null);
    try {
      const result = await invoke<DeviceDiagnostics>("get_device_diagnostics", { serial });
      setDiagnostic(result); setMessage("Read-only diagnostics completed. No device settings or personal files were changed.");
    } catch (e) { setError(String(e)); }
    finally { setDiagnosing(false); }
  }

  const authorized = devices.filter(d => d.state === "device");
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="logo"><Smartphone/></div><div><b>ellprime<span>devicecare</span></b><small>DEVICE SERVICE SUITE</small></div></div>
      <div className="workspace"><i/> Personal workstation</div>
      <nav>{nav.map(([label, Icon]) => <button key={label} className={active === label ? "nav active" : "nav"} onClick={() => setActive(label)}><Icon/><span>{label}</span></button>)}</nav>
      <div className="bottom"><div className="help"><ShieldCheck/><b>Safe diagnostics</b><p>Read-only checks for devices you are authorized to service.</p></div><div className="profile"><div className="avatar">E</div><div><b>Ellprime Group</b><small>Technician workspace</small></div></div></div>
    </aside>
    <main>
      <header><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="topstatus"><i/> Local device service</div></header>
      <div className="page">
        <div className="intro"><div><small>ELLPRIME DEVICECARE • DESKTOP</small><h1>{active === "Overview" ? "Device workspace" : "Device diagnostics"}</h1><p>Android device discovery and read-only service diagnostics.</p></div><div className="version"><i/> PHASE 3 <b>v0.3.0</b></div></div>

        <section className="hero"><div className="device-art"><div className="orbit one"/><div className="orbit two"/><div className="phone"><Smartphone/></div><div className="usb"><Usb/></div></div><div className="hero-copy"><small>● ANDROID DEVICE BRIDGE</small><h2>Connect your Android device</h2><p>Connect a phone over USB, approve its debugging prompt, then scan to read its device diagnostics.</p><button onClick={scanDevices} disabled={scanning}>{scanning ? <LoaderCircle className="spin"/> : <RefreshCw/>}{scanning ? "Scanning…" : "Scan for devices"} <ArrowRight/></button></div><div className="hero-watermark">DEVICE<br/>BRIDGE</div></section>

        <div className="section-title"><div><h3>{active === "Overview" ? "Connected devices" : "Diagnostic workspace"}</h3><p>Only authorized and online devices can be diagnosed.</p></div><button className="refresh" onClick={scanDevices} disabled={scanning}>{scanning ? <LoaderCircle className="spin"/> : <RefreshCw/>} Scan again</button></div>
        <section className="panel device-panel">
          <div className="device-summary"><div className="summary-item"><span>ADB STATUS</span><b className={adbAvailable ? "status-good" : adbAvailable === false ? "status-bad" : ""}>{adbAvailable === null ? "Not checked" : adbAvailable ? "Available" : "Not installed"}</b></div><div className="summary-item"><span>AUTHORIZED DEVICES</span><b>{authorized.length}</b></div><div className="summary-item"><span>DEVICES DETECTED</span><b>{devices.length}</b></div></div>
          {devices.length === 0 ? <div className="no-devices"><Usb size={22}/><b>No Android devices detected</b><span>Install Android Platform-Tools, enable USB debugging, connect a data-capable cable and approve the authorization prompt.</span></div> : <div className="device-list">{devices.map(device => <div className="device-row" key={device.serial}><div className="device-icon"><Smartphone/></div><div className="device-main"><b>{device.model || "Android device"}</b><small>{device.manufacturer || "Manufacturer unavailable"} · {device.serial}</small><small>{device.state === "device" ? `Android ${device.androidVersion || "?"} · API ${device.sdkVersion || "?"}` : device.state === "unauthorized" ? "Approve USB debugging on the phone." : `Connection state: ${device.state}`}</small></div><span className={device.state === "device" ? "device-state good" : "device-state warn"}>{device.state === "device" ? "Authorized" : device.state}</span>{device.state === "device" && <button className="refresh" onClick={() => { setActive("Device diagnostics"); runDiagnostics(device.serial); }} disabled={diagnosing}>{diagnosing ? <LoaderCircle className="spin"/> : <Activity/>} Diagnose</button>}</div>)}</div>}
          {adbAvailable === false && <div className="install-note"><AlertTriangle/><span><b>Android Platform-Tools required.</b> Install Google's official ADB tools and add their folder to Windows PATH.</span></div>}
        </section>

        {error && <div className="error-note"><AlertTriangle size={16}/>{error}</div>}
        {diagnostic && <><div className="section-title"><div><h3>Diagnostic report</h3><p>Device: {diagnostic.model || diagnostic.serial} · Report generated locally</p></div><span className="ready"><CheckCircle2/> READ ONLY</span></div>
          <div className="stats">
            <div className="stat"><div className="stat-head">BATTERY LEVEL <span><BatteryCharging/></span></div><strong>{diagnostic.battery.levelPercent === null ? "—" : `${diagnostic.battery.levelPercent}%`}</strong><p>{diagnostic.battery.status || "Status unavailable"}</p></div>
            <div className="stat"><div className="stat-head">BATTERY HEALTH <span><Activity/></span></div><strong className="small-value">{diagnostic.battery.health || "Unavailable"}</strong><p>Reported by Android; not a lifespan estimate</p></div>
            <div className="stat"><div className="stat-head">STORAGE USED <span><HardDrive/></span></div><strong>{diagnostic.storage.usedPercent === null ? "—" : `${diagnostic.storage.usedPercent}%`}</strong><p>{formatBytes(diagnostic.storage.usedBytes)} of {formatBytes(diagnostic.storage.totalBytes)}</p></div>
            <div className="stat"><div className="stat-head">BATTERY TEMPERATURE <span><Cpu/></span></div><strong>{diagnostic.battery.temperatureC === null ? "—" : `${diagnostic.battery.temperatureC.toFixed(1)}°C`}</strong><p>{diagnostic.battery.voltageMv ? `${diagnostic.battery.voltageMv} mV` : "Voltage unavailable"}</p></div>
          </div>
          <section className="panel report-panel"><div className="panel-head"><div><h3>Device information</h3><p>System properties reported by the connected device.</p></div></div><div className="report-grid">{[["Manufacturer",diagnostic.manufacturer],["Model",diagnostic.model],["Android version",diagnostic.androidVersion],["SDK version",diagnostic.sdkVersion],["Device codename",diagnostic.deviceName],["Hardware",diagnostic.hardware],["Power source",diagnostic.battery.plugged],["Storage available",formatBytes(diagnostic.storage.availableBytes)]].map(([label,value]) => <div className="report-field" key={label}><span>{label}</span><b>{value || "Unavailable"}</b></div>)}</div>{diagnostic.notes.length > 0 && <div className="report-notes"><b>Diagnostic notes</b>{diagnostic.notes.map(note => <p key={note}>• {note}</p>)}</div>}</section>
        </>}
        <div className="safety"><ShieldCheck/><p><b>Privacy and safety.</b> Diagnostics use fixed, read-only Android commands. The app does not browse personal files, execute custom shell input, change settings, or bypass screen/account protections.</p></div>
        <div className="message"><i/> {message}</div>
        <footer><span>© 2026 Ellprime Group. All rights reserved.</span><span>DeviceCare v0.3.0 • Windows desktop</span></footer>
      </div>
    </main>
  </div>;
}
