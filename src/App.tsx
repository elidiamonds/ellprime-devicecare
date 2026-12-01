import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Activity, ArrowRight, CheckCircle2, ChevronDown, CircleHelp, Cpu, FileClock, FolderOpen, Gauge, HardDrive, LayoutDashboard, LifeBuoy, LoaderCircle, Menu, MonitorSmartphone, RefreshCw, Settings, ShieldCheck, Smartphone, Sparkles, Usb, Wifi, X, AlertTriangle, Cable } from "lucide-react";

type AndroidDevice = {
  serial: string;
  state: string;
  model: string | null;
  manufacturer: string | null;
  androidVersion: string | null;
  sdkVersion: string | null;
  product: string | null;
};
type DeviceScanResult = {
  adbAvailable: boolean;
  adbVersion: string | null;
  devices: AndroidDevice[];
  message: string;
};

const items = [
  ["Overview", LayoutDashboard, "WORKSPACE"],
  ["Device diagnostics", Activity, "DEVICE TOOLS"],
  ["File manager", FolderOpen, "DEVICE TOOLS"],
  ["App manager", Smartphone, "DEVICE TOOLS"],
  ["Backup & restore", HardDrive, "DEVICE TOOLS"],
  ["Repair history", FileClock, "WORKSPACE"],
  ["AI assistant", Sparkles, "INTELLIGENCE"],
  ["Settings", Settings, "PREFERENCES"],
] as const;

function stateLabel(state: string) {
  if (state === "device") return "Authorized";
  if (state === "unauthorized") return "Authorization required";
  if (state === "offline") return "Offline";
  return state;
}

function DeviceList({ devices }: { devices: AndroidDevice[] }) {
  if (devices.length === 0) {
    return <div className="no-devices"><Cable size={22}/><b>No Android devices detected</b><span>Connect a phone with a data-capable USB cable, enable Developer options and USB debugging, then approve the computer prompt on the phone.</span></div>;
  }
  return <div className="device-list">{devices.map(device => <div className="device-row" key={device.serial}>
    <div className="device-icon"><Smartphone size={20}/></div>
    <div className="device-main"><b>{device.model || "Android device"}</b><small>{device.manufacturer || "Manufacturer unavailable"} · {device.serial}</small>
      {device.state === "device" && <small>{[device.androidVersion && `Android ${device.androidVersion}`, device.sdkVersion && `API ${device.sdkVersion}`, device.product].filter(Boolean).join(" · ")}</small>}
      {device.state === "unauthorized" && <small>Unlock the phone and approve the USB debugging authorization prompt.</small>}
      {device.state === "offline" && <small>Reconnect the cable or restart the device and try scanning again.</small>}
    </div>
    <span className={device.state === "device" ? "device-state good" : "device-state warn"}>{stateLabel(device.state)}</span>
  </div>)}</div>;
}

export default function App() {
  const [active, setActive] = useState("Overview");
  const [menu, setMenu] = useState(false);
  const [message, setMessage] = useState("Connect an Android device with USB debugging enabled to begin.");
  const [devices, setDevices] = useState<AndroidDevice[]>([]);
  const [adbAvailable, setAdbAvailable] = useState<boolean | null>(null);
  const [adbVersion, setAdbVersion] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [lastScan, setLastScan] = useState<string | null>(null);

  async function scanDevices() {
    setScanning(true);
    setMessage("Checking ADB and scanning USB-connected Android devices…");
    try {
      const result = await invoke<DeviceScanResult>("scan_android_devices");
      setDevices(result.devices);
      setAdbAvailable(result.adbAvailable);
      setAdbVersion(result.adbVersion);
      setLastScan(new Date().toLocaleTimeString());
      setMessage(result.message);
    } catch (error) {
      setAdbAvailable(null);
      setMessage(`Device discovery is available in the installed desktop app. ${String(error)}`);
    } finally {
      setScanning(false);
    }
  }

  const connectedCount = devices.filter(device => device.state === "device").length;

  return <div className="shell">
    {menu && <button className="scrim" onClick={() => setMenu(false)} aria-label="Close menu"/>}
    <aside className={menu ? "sidebar open" : "sidebar"}>
      <div className="brand"><div className="logo"><Smartphone/></div><div><b>ellprime<span>devicecare</span></b><small>DEVICE SERVICE SUITE</small></div><button className="close" onClick={() => setMenu(false)}><X/></button></div>
      <div className="workspace"><i/> Personal workstation <ChevronDown/></div>
      <nav>{items.map(([label, Icon, group], index) => <div key={label}>{group !== items[index - 1]?.[2] && <label>{group}</label>}<button className={active === label ? "nav active" : "nav"} onClick={() => { setActive(label); setMenu(false); }}><Icon/><span>{label}</span>{label === "AI assistant" && <em>NEW</em>}</button></div>)}</nav>
      <div className="bottom"><div className="help"><LifeBuoy/><b>Need a hand?</b><p>Guides and troubleshooting resources will be available here.</p></div><div className="profile"><div className="avatar">E</div><div><b>Ellprime Group</b><small>Technician workspace</small></div></div></div>
    </aside>
    <main>
      <header><button className="hamb" onClick={() => setMenu(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="topstatus"><i/> Local device service <CircleHelp/><div className="avatar">E</div></div></header>
      <div className="page">
        <div className="intro"><div><small>ELLPRIME DEVICECARE　•　DESKTOP</small><h1>{active === "Overview" ? "Device workspace" : active}</h1><p>Your Android service centre, all in one place.</p></div><div className="version"><i/> DEVICE DISCOVERY <b>v0.2.0</b></div></div>

        {active === "Overview" ? <>
          <section className="hero"><div className="device-art"><div className="orbit one"/><div className="orbit two"/><div className="phone"><Smartphone/></div><div className="usb"><Usb/></div></div><div className="hero-copy"><small>●　ANDROID DEVICE BRIDGE</small><h2>Connect your Android device</h2><p>Connect a phone over USB, approve its debugging prompt, then scan to identify the device and read basic system information.</p><button onClick={scanDevices} disabled={scanning}>{scanning ? <LoaderCircle className="spin"/> : <RefreshCw/>}{scanning ? "Scanning…" : "Scan for devices"} <ArrowRight/></button></div><div className="hero-watermark">DEVICE<br/>BRIDGE</div></section>

          <div className="section-title"><div><h3>Connected devices</h3><p>Live results from Android Debug Bridge.</p></div><button className="refresh" onClick={scanDevices} disabled={scanning}>{scanning ? <LoaderCircle className="spin"/> : <RefreshCw/>} Scan again</button></div>
          <section className="panel device-panel">
            <div className="device-summary"><div className="summary-item"><span>ADB STATUS</span><b className={adbAvailable ? "status-good" : adbAvailable === false ? "status-bad" : ""}>{adbAvailable === null ? "Not checked" : adbAvailable ? "Available" : "Not installed"}</b></div><div className="summary-item"><span>AUTHORIZED DEVICES</span><b>{connectedCount}</b></div><div className="summary-item"><span>LAST SCAN</span><b>{lastScan || "Not yet scanned"}</b></div></div>
            {adbVersion && <div className="adb-version">{adbVersion}</div>}
            <DeviceList devices={devices}/>
            {adbAvailable === false && <div className="install-note"><AlertTriangle size={17}/><span><b>Android Platform-Tools required.</b> Install Google's official Android SDK Platform-Tools, add its folder to your Windows PATH, restart DeviceCare, and scan again.</span></div>}
          </section>

          <div className="section-title"><div><h3>Workspace overview</h3><p>A quick look at your device service environment.</p></div></div>
          <div className="stats">{[["CONNECTED DEVICES",String(connectedCount),"authorized",MonitorSmartphone],["DEVICES DETECTED",String(devices.length),"USB / ADB",Usb],["BACKUPS CREATED","0","backups",HardDrive],["DEVICE HEALTH","—","","ShieldCheck"]].map(([title,value,unit,Icon]) => <div className="stat" key={title as string}><div className="stat-head">{title}<span><Icon/></span></div><strong>{value as string}<small> {unit as string}</small></strong><p>{title === "CONNECTED DEVICES" ? "Authorized and responding" : title === "DEVICES DETECTED" ? "Includes unauthorized or offline" : "Available in later milestones"}</p></div>)}</div>

          <div className="columns"><section className="panel"><div className="panel-head"><div><h3>Quick access</h3><p>Tools for your device service workflow.</p></div><small>04 TOOLS</small></div><div className="tools">{[["Device diagnostics","Inspect device status and health.",Activity],["File manager","Browse and transfer device files.",FolderOpen],["App manager","Review installed applications.",Smartphone],["Backup & restore","Protect supported device data.",HardDrive]].map(([name, desc, Icon]) => <button className="tool" key={name as string} onClick={() => setActive(name as string)}><span><Icon/></span><div><b>{name as string}</b><small>{desc as string}</small></div><ArrowRight/></button>)}</div></section>
            <section className="panel"><div className="panel-head"><div><h3>System readiness</h3><p>Desktop environment checklist.</p></div><small className="ready"><CheckCircle2/> PHASE 2</small></div><div className="checks"><div><CheckCircle2/><span><b>Application workspace</b><small>Interface loaded successfully</small></span><em>READY</em></div><div><CheckCircle2/><span><b>ADB device discovery</b><small>Read-only device scan implemented</small></span><em>READY</em></div><div><Wifi/><span><b>Device authorization</b><small>Android approval is required</small></span><em className="pending">USER ACTION</em></div><div><Cpu/><span><b>Diagnostic engine</b><small>Next implementation milestone</small></span><em className="pending">NEXT</em></div></div></section></div>
          <div className="safety"><ShieldCheck/><p><b>Built with device safety in mind.</b> DeviceCare reads basic properties only from authorized devices. It does not bypass security controls or modify device data.</p></div>
        </> : active === "Device diagnostics" ? <section className="panel diagnostics-panel"><div className="panel-head"><div><h3>Android device discovery</h3><p>Read-only connection status and device identification.</p></div><button className="refresh" onClick={scanDevices} disabled={scanning}>{scanning ? <LoaderCircle className="spin"/> : <RefreshCw/>} Scan devices</button></div><div className="device-summary"><div className="summary-item"><span>ADB</span><b>{adbAvailable === null ? "Not checked" : adbAvailable ? "Available" : "Missing"}</b></div><div className="summary-item"><span>AUTHORIZED</span><b>{connectedCount}</b></div><div className="summary-item"><span>DETECTED</span><b>{devices.length}</b></div></div><DeviceList devices={devices}/>{!lastScan && <p className="hint">Run a scan to check your connected devices.</p>}</section> : <section className="empty"><div><Settings/></div><h2>{active} is on the roadmap</h2><p>This module will become available as the device-service foundation is implemented and tested.</p><button onClick={() => setActive("Overview")}>Back to overview <ArrowRight/></button></section>}

        <div className="message"><i/> {message}</div>
        <footer><span>© 2026 Ellprime Group. All rights reserved.</span><span>● DeviceCare v0.2.0　•　Built for Windows</span></footer>
      </div>
    </main>
  </div>;
}
