# Ellprime DeviceCare

**Windows-first Android diagnostics and service workstation by Ellprime Group.**

Ellprime DeviceCare is a desktop toolkit for authorized Android device discovery, diagnostics, file management, backup workflows, and guided service.

## Current release: 0.3.0 — Phase 3 read-only diagnostics

- Tauri 2 + Rust desktop shell
- React + TypeScript + Vite frontend
- Read-only Android Debug Bridge (ADB) discovery
- Authorized / unauthorized / offline connection states
- Basic device properties for authorized devices\n- Read-only battery and /data storage diagnostics\n- Hardware and Android system information\n- On-screen diagnostic report with unavailable-field notes
- Responsive dashboard and device status view

## Windows development requirements

- Node.js 20+ and npm
- Rust stable and Microsoft C++ Build Tools
- WebView2 Runtime
- Android SDK Platform-Tools (ADB), added to Windows PATH for device discovery

See [Windows Android setup](docs/ANDROID-SETUP.md).

## Development

```bash
npm install
npm run dev
npm run tauri dev
npm run build
cargo check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml
```

## Product roadmap

1. Desktop foundation — implemented
2. Android device discovery — implemented; physical Windows device validation pending
3. Non-destructive diagnostics and reports — implemented; device validation pending
4. Authorized file transfer, backup and app inventory
5. Optional AI-assisted diagnostic explanations
6. Security review, testing and Windows release packaging

## Safety and privacy

Phase 2 runs fixed ADB discovery and property-read operations only. It does not execute arbitrary shell commands, copy personal files, modify device settings, install packages, unlock bootloaders, root devices, or bypass screen/account protections. USB debugging authorization must be approved by the device owner on the phone.

Device content remains local unless a future feature explicitly requests informed consent for a disclosed cloud service.

## License

Copyright © Ellprime Group. All rights reserved. No redistribution or commercial reuse without written authorization.
