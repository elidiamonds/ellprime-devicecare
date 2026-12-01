# Product Roadmap

## Milestone 1 — Desktop foundation
- [x] React + TypeScript + Vite frontend
- [x] Tauri 2 and Rust entry point
- [x] Responsive dashboard and navigation

## Milestone 2 — Android device discovery
- [x] Detect ADB availability from the Windows PATH
- [x] Scan connected devices with `adb devices -l`
- [x] Distinguish authorized, unauthorized and offline states
- [x] Read basic properties from authorized devices only
- [x] Keep process arguments fixed; do not execute arbitrary shell input
- [ ] Validate against physical Android devices on Windows
- [ ] Add automated Rust tests and connection-state polling

## Milestone 3 — Diagnostics
- Non-destructive device information and diagnostic reports
- Local repair-history persistence

## Milestone 4 — Authorized utilities
- User-selected file transfer and backup where Android permissions allow
- Application inventory and supported package-management operations
- Preview and explicit confirmation for changes

## Milestone 5 — AI assistant
- Provider-neutral cloud and optional local model interfaces
- Minimum diagnostic context shared only with explicit consent
- AI output remains advisory; no free-form generated shell commands

## Milestone 6 — Release readiness
- Integration tests, security review, dependency audit, accessibility and Windows packaging

## Non-goals
- FRP, account-lock, screen-lock or anti-theft bypass
- Exploit-based access or privilege escalation
- Silent destructive operations or universal repair claims
