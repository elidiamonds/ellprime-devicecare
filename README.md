# Ellprime DeviceCare

**Windows-first Android diagnostics and service workstation by Ellprime Group.**

Ellprime DeviceCare is a desktop toolkit for authorized Android device discovery, diagnostics, file management, backup workflows, and guided service. This repository is being developed in milestones, beginning with the desktop foundation.

## Technology
- Tauri 2 + Rust desktop shell
- React + TypeScript + Vite frontend
- Android Debug Bridge (ADB) through a constrained native service layer
- Local-first persistence; SQLite planned for device and repair history

## Development
Requirements: Node.js 20+, npm, Rust stable, Microsoft C++ Build Tools and WebView2 on Windows.

- `npm install`
- `npm run dev` — frontend development
- `npm run tauri dev` — desktop development
- `npm run tauri build` — Windows installer build

## Product milestones
1. Desktop foundation and responsive workspace
2. Authorized Android device discovery
3. Non-destructive diagnostics and reports
4. Authorized file transfer, backup and app inventory
5. Optional AI-assisted diagnostic explanations
6. Security review, testing and Windows release packaging

## Safety and privacy
No FRP, account-lock, screen-lock or anti-theft bypass. No exploit-based access or unauthorized data extraction. Destructive operations require a clear explanation and explicit confirmation. AI recommendations are advisory; arbitrary generated shell commands are never executed. Device content remains local unless the user explicitly opts into a disclosed cloud feature.

## License
Copyright © Ellprime Group. All rights reserved. No redistribution or commercial reuse without written authorization.
