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

fn run_adb(args: &[&str]) -> Result<String, String> {
    let output = Command::new("adb")
        .args(args)
        .output()
        .map_err(|error| {
            if error.kind() == std::io::ErrorKind::NotFound {
                "ADB was not found. Install Android SDK Platform-Tools and add its folder to PATH.".to_string()
            } else {
                format!("Could not start ADB: {error}")
            }
        })?;

    if !output.status.success() {
        let detail = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if detail.is_empty() {
            format!("ADB exited with status {}.", output.status)
        } else {
            detail
        });
    }

    Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

fn safe_serial(serial: &str) -> bool {
    !serial.is_empty()
        && serial.len() <= 128
        && serial
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || b"._:-".contains(&byte))
}

fn read_property(serial: &str, property: &str) -> Option<String> {
    if !safe_serial(serial) {
        return None;
    }

    // Fixed ADB subcommand and property; serial is a separate process argument.
    // No shell is involved and no caller-supplied command is executed.
    let output = Command::new("adb")
        .args(["-s", serial, "shell", "getprop", property])
        .output()
        .ok()?;

    if !output.status.success() {
        return None;
    }

    let value = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if value.is_empty() { None } else { Some(value) }
}

fn descriptor_value(line: &str, key: &str) -> Option<String> {
    line.split_whitespace()
        .find_map(|part| part.strip_prefix(&format!("{key}:")))
        .map(|value| value.replace('_', " "))
        .filter(|value| !value.is_empty())
}

#[tauri::command]
pub fn scan_android_devices() -> DeviceScanResult {
    let version = match run_adb(&["version"]) {
        Ok(output) => output.lines().next().map(str::to_string),
        Err(error) => {
            return DeviceScanResult {
                adb_available: false,
                adb_version: None,
                devices: Vec::new(),
                message: error,
            };
        }
    };

    let listing = match run_adb(&["devices", "-l"]) {
        Ok(output) => output,
        Err(error) => {
            return DeviceScanResult {
                adb_available: true,
                adb_version: version,
                devices: Vec::new(),
                message: format!("ADB is installed, but device discovery failed: {error}"),
            };
        }
    };

    let mut devices = Vec::new();

    for line in listing.lines().skip(1) {
        let mut fields = line.split_whitespace();
        let Some(serial) = fields.next() else { continue };
        let Some(state) = fields.next() else { continue };

        if serial == "*" || !safe_serial(serial) {
            continue;
        }

        let authorized = state == "device";
        let model_from_descriptor = descriptor_value(line, "model");

        devices.push(AndroidDevice {
            serial: serial.to_string(),
            state: state.to_string(),
            model: if authorized {
                read_property(serial, "ro.product.model").or(model_from_descriptor)
            } else {
                model_from_descriptor
            },
            manufacturer: if authorized {
                read_property(serial, "ro.product.manufacturer")
            } else {
                None
            },
            android_version: if authorized {
                read_property(serial, "ro.build.version.release")
            } else {
                None
            },
            sdk_version: if authorized {
                read_property(serial, "ro.build.version.sdk")
            } else {
                None
            },
            product: if authorized {
                read_property(serial, "ro.product.name")
            } else {
                descriptor_value(line, "product")
            },
        });
    }

    let count = devices.len();
    DeviceScanResult {
        adb_available: true,
        adb_version: version,
        devices,
        message: if count == 0 {
            "ADB is ready. No Android devices were detected.".to_string()
        } else {
            format!("ADB detected {count} device(s).")
        },
    }
}

#[cfg(test)]
mod tests {
    use super::{descriptor_value, safe_serial};

    #[test]
    fn accepts_common_adb_serial_formats() {
        assert!(safe_serial("R58N123ABC"));
        assert!(safe_serial("192.168.1.5:5555"));
    }

    #[test]
    fn rejects_empty_or_command_like_serials() {
        assert!(!safe_serial(""));
        assert!(!safe_serial("device;whoami"));
        assert!(!safe_serial("serial with spaces"));
    }

    #[test]
    fn parses_model_and_product_descriptors() {
        let line = "ZX1G22B7 device product:oriole model:Pixel_6 device:oriole";
        assert_eq!(descriptor_value(line, "model").as_deref(), Some("Pixel 6"));
        assert_eq!(descriptor_value(line, "product").as_deref(), Some("oriole"));
    }
}
