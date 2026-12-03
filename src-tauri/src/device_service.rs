use serde::Serialize;
use std::process::Command;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AndroidDevice {
    pub serial: String,
    pub state: String,
    pub model: Option<String>,
    pub manufacturer: Option<String>,
    pub android_version: Option<String>,
    pub sdk_version: Option<String>,
    pub product: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceScanResult {
    pub adb_available: bool,
    pub adb_version: Option<String>,
    pub devices: Vec<AndroidDevice>,
    pub message: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BatteryDiagnostics {
    pub level_percent: Option<u8>,
    pub status: Option<String>,
    pub health: Option<String>,
    pub temperature_c: Option<f64>,
    pub voltage_mv: Option<u32>,
    pub plugged: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageDiagnostics {
    pub filesystem: Option<String>,
    pub total_bytes: Option<u64>,
    pub used_bytes: Option<u64>,
    pub available_bytes: Option<u64>,
    pub used_percent: Option<u8>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceDiagnostics {
    pub serial: String,
    pub model: Option<String>,
    pub manufacturer: Option<String>,
    pub android_version: Option<String>,
    pub sdk_version: Option<String>,
    pub device_name: Option<String>,
    pub hardware: Option<String>,
    pub battery: BatteryDiagnostics,
    pub storage: StorageDiagnostics,
    pub notes: Vec<String>,
}

fn run_adb(args: &[&str]) -> Result<String, String> {
    let output = Command::new("adb").args(args).output().map_err(|error| {
        if error.kind() == std::io::ErrorKind::NotFound {
            "ADB was not found. Install Android SDK Platform-Tools and add its folder to PATH.".to_string()
        } else {
            format!("Could not start ADB: {error}")
        }
    })?;
    if !output.status.success() {
        let detail = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if detail.is_empty() { format!("ADB exited with status {}.", output.status) } else { detail });
    }
    Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

fn safe_serial(serial: &str) -> bool {
    !serial.is_empty() && serial.len() <= 128
        && serial.bytes().all(|byte| byte.is_ascii_alphanumeric() || b"._:-".contains(&byte))
}

fn adb_device_output(serial: &str, args: &[&str]) -> Option<String> {
    if !safe_serial(serial) { return None; }
    let mut command_args = vec!["-s", serial];
    command_args.extend_from_slice(args);
    let output = Command::new("adb").args(&command_args).output().ok()?;
    if !output.status.success() { return None; }
    Some(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

fn read_property(serial: &str, property: &str) -> Option<String> {
    let output = adb_device_output(serial, &["shell", "getprop", property])?;
    if output.is_empty() { None } else { Some(output) }
}

fn descriptor_value(line: &str, key: &str) -> Option<String> {
    line.split_whitespace().find_map(|part| part.strip_prefix(&format!("{key}:")))
        .map(|value| value.replace('_', " ")).filter(|value| !value.is_empty())
}

fn parse_battery(raw: &str) -> BatteryDiagnostics {
    let value = |key: &str| -> Option<String> {
        raw.lines().find_map(|line| {
            let (name, val) = line.trim().split_once(':')?;
            if name.trim().eq_ignore_ascii_case(key) { Some(val.trim().to_string()) } else { None }
        })
    };
    let level_percent = value("level").and_then(|v| v.parse::<u8>().ok()).filter(|v| *v <= 100);
    let temperature_c = value("temperature").and_then(|v| v.parse::<f64>().ok()).map(|v| v / 10.0);
    let voltage_mv = value("voltage").and_then(|v| v.parse::<u32>().ok());
    BatteryDiagnostics {
        level_percent,
        status: value("status").map(|v| match v.as_str() { "1" => "Unknown".into(), "2" => "Charging".into(), "3" => "Discharging".into(), "4" => "Not charging".into(), "5" => "Full".into(), _ => v }),
        health: value("health").map(|v| match v.as_str() { "1" => "Unknown".into(), "2" => "Good".into(), "3" => "Overheat".into(), "4" => "Dead".into(), "5" => "Over voltage".into(), "6" => "Unspecified failure".into(), "7" => "Cold".into(), _ => v }),
        temperature_c,
        voltage_mv,
        plugged: value("AC powered").map(|v| if v == "true" { "AC" } else { "" }.to_string())
            .filter(|v| !v.is_empty())
            .or_else(|| {
                let usb = value("USB powered").as_deref() == Some("true");
                let wireless = value("Wireless powered").as_deref() == Some("true");
                if usb { Some("USB".into()) } else if wireless { Some("Wireless".into()) } else { Some("Not plugged in".into()) }
            }),
    }
}

fn parse_storage(raw: &str) -> StorageDiagnostics {
    for line in raw.lines().skip(1) {
        let fields: Vec<&str> = line.split_whitespace().collect();
        if fields.len() < 6 { continue; }
        let (Some(total), Some(used), Some(available)) = (
            fields.get(1).and_then(|v| v.parse::<u64>().ok()),
            fields.get(2).and_then(|v| v.parse::<u64>().ok()),
            fields.get(3).and_then(|v| v.parse::<u64>().ok()),
        ) else { continue; };
        let percent = fields.get(4).and_then(|v| v.trim_end_matches('%').parse::<u8>().ok());
        return StorageDiagnostics {
            filesystem: fields.first().map(|v| (*v).to_string()),
            total_bytes: Some(total.saturating_mul(1024)),
            used_bytes: Some(used.saturating_mul(1024)),
            available_bytes: Some(available.saturating_mul(1024)),
            used_percent: percent,
        };
    }
    StorageDiagnostics { filesystem: None, total_bytes: None, used_bytes: None, available_bytes: None, used_percent: None }
}

#[tauri::command]
pub fn scan_android_devices() -> DeviceScanResult {
    let version = match run_adb(&["version"]) {
        Ok(output) => output.lines().next().map(str::to_string),
        Err(error) => return DeviceScanResult { adb_available: false, adb_version: None, devices: Vec::new(), message: error },
    };
    let listing = match run_adb(&["devices", "-l"]) {
        Ok(output) => output,
        Err(error) => return DeviceScanResult { adb_available: true, adb_version: version, devices: Vec::new(), message: format!("ADB is installed, but device discovery failed: {error}") },
    };
    let mut devices = Vec::new();
    for line in listing.lines().skip(1) {
        let mut fields = line.split_whitespace();
        let Some(serial) = fields.next() else { continue };
        let Some(state) = fields.next() else { continue };
        if serial == "*" || !safe_serial(serial) { continue; }
        let authorized = state == "device";
        devices.push(AndroidDevice {
            serial: serial.to_string(), state: state.to_string(),
            model: if authorized { read_property(serial, "ro.product.model").or_else(|| descriptor_value(line, "model")) } else { descriptor_value(line, "model") },
            manufacturer: if authorized { read_property(serial, "ro.product.manufacturer") } else { None },
            android_version: if authorized { read_property(serial, "ro.build.version.release") } else { None },
            sdk_version: if authorized { read_property(serial, "ro.build.version.sdk") } else { None },
            product: if authorized { read_property(serial, "ro.product.name") } else { descriptor_value(line, "product") },
        });
    }
    let count = devices.len();
    DeviceScanResult { adb_available: true, adb_version: version, devices, message: if count == 0 { "ADB is ready. No Android devices were detected.".into() } else { format!("ADB detected {count} device(s).") } }
}

#[tauri::command]
pub fn get_device_diagnostics(serial: String) -> Result<DeviceDiagnostics, String> {
    if !safe_serial(&serial) { return Err("Invalid device identifier.".into()); }
    let state = run_adb(&["-s", &serial, "get-state"])?;
    if state.trim() != "device" { return Err("The device is not authorized and online. Approve the USB debugging prompt, then scan again.".into()); }

    // Only fixed, read-only Android commands are permitted here.
    let battery_raw = adb_device_output(&serial, &["shell", "dumpsys", "battery"]);
    let storage_raw = adb_device_output(&serial, &["shell", "df", "-k", "/data"]);
    let mut notes = Vec::new();
    let battery = battery_raw.as_deref().map(parse_battery).unwrap_or_else(|| {
        notes.push("Battery details are not exposed by this device or Android build.".into());
        BatteryDiagnostics { level_percent: None, status: None, health: None, temperature_c: None, voltage_mv: None, plugged: None }
    });
    let storage = storage_raw.as_deref().map(parse_storage).unwrap_or_else(|| {
        notes.push("Storage statistics for /data are unavailable.".into());
        StorageDiagnostics { filesystem: None, total_bytes: None, used_bytes: None, available_bytes: None, used_percent: None }
    });
    if battery.health.is_none() { notes.push("Battery health status is unavailable; no battery-life estimate is inferred.".into()); }

    Ok(DeviceDiagnostics {
        serial: serial.clone(),
        model: read_property(&serial, "ro.product.model"),
        manufacturer: read_property(&serial, "ro.product.manufacturer"),
        android_version: read_property(&serial, "ro.build.version.release"),
        sdk_version: read_property(&serial, "ro.build.version.sdk"),
        device_name: read_property(&serial, "ro.product.device"),
        hardware: read_property(&serial, "ro.hardware"),
        battery, storage, notes,
    })
}

#[cfg(test)]
mod tests {
    use super::{descriptor_value, parse_battery, parse_storage, safe_serial};

    #[test] fn accepts_common_adb_serial_formats() { assert!(safe_serial("R58N123ABC")); assert!(safe_serial("192.168.1.5:5555")); }
    #[test] fn rejects_empty_or_command_like_serials() { assert!(!safe_serial("")); assert!(!safe_serial("device;whoami")); assert!(!safe_serial("serial with spaces")); }
    #[test] fn parses_model_and_product_descriptors() {
        let line = "ZX1G22B7 device product:oriole model:Pixel_6 device:oriole";
        assert_eq!(descriptor_value(line, "model").as_deref(), Some("Pixel 6"));
        assert_eq!(descriptor_value(line, "product").as_deref(), Some("oriole"));
    }
    #[test] fn parses_battery_values_without_inventing_health() {
        let battery = parse_battery("level: 78\nstatus: 2\nhealth: 2\ntemperature: 315\nvoltage: 4200\nUSB powered: true");
        assert_eq!(battery.level_percent, Some(78));
        assert_eq!(battery.status.as_deref(), Some("Charging"));
        assert_eq!(battery.temperature_c, Some(31.5));
        assert_eq!(battery.voltage_mv, Some(4200));
    }
    #[test] fn parses_storage_values() {
        let storage = parse_storage("Filesystem 1K-blocks Used Available Use% Mounted on\n/dev/block/dm-1 1000000 400000 600000 40% /data");
        assert_eq!(storage.used_percent, Some(40));
        assert_eq!(storage.total_bytes, Some(1_024_000_000));
    }
}
