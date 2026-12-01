# Android device setup (Windows)

Phase 2 uses Android Debug Bridge (ADB) for read-only device discovery.

## 1. Install Android Platform-Tools

1. Download the official **SDK Platform-Tools for Windows** from https://developer.android.com/tools/releases/platform-tools.
2. Extract the ZIP file to a stable folder, for example `C:\\Android\\platform-tools`.
3. Add that folder to your Windows user or system `PATH`.
4. Open a new PowerShell window and run `adb version` to confirm Windows can find ADB.
5. Restart Ellprime DeviceCare after changing PATH.

Do not download ADB executables from unofficial driver or download sites.

## 2. Prepare your Android phone

1. Use a USB cable that supports data, not charging only.
2. On your own device, enable Developer options using the manufacturer's documented steps.
3. Enable USB debugging.
4. Connect the phone to the PC and unlock its screen.
5. Review the RSA debugging prompt on the phone and approve it only if you trust this PC.

If the phone shows as `unauthorized`, unlock it and review the authorization prompt. DeviceCare does not attempt to approve it or bypass this control.

## 3. Scan in DeviceCare

1. Open DeviceCare.
2. Select **Scan for devices**.
3. Review the device state:
   - **Authorized** — ADB can read the limited device properties used by this phase.
   - **Authorization required** — the phone has not approved this computer.
   - **Offline** — ADB can see the device entry but it is not responding.
4. The application shows model, manufacturer, Android release, SDK level and product when the authorized device makes those properties available.

## Troubleshooting

- **ADB not installed:** confirm the Platform-Tools folder is in PATH, then restart DeviceCare.
- **No device detected:** try a known data-capable cable and another USB port.
- **Unauthorized:** unlock the phone and approve its USB debugging prompt.
- **Offline:** reconnect the cable, keep the device awake, and scan again.
- **Windows driver issue:** use the device manufacturer's official USB driver or Windows Update. Avoid third-party driver bundles.

## Privacy and safety

This phase performs device discovery and reads a small set of system properties only after ADB reports the device as authorized. It does not copy personal files, change settings, install packages, unlock the bootloader, root the phone, or bypass screen/account protections.
