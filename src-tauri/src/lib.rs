mod device_service;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            device_service::scan_android_devices,
            device_service::get_device_diagnostics
        ])
        .run(tauri::generate_context!())
        .expect("error while running Ellprime DeviceCare");
}
