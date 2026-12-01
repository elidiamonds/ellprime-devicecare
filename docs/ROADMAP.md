# Product Roadmap

## Milestone 1 — Desktop foundation
- [x] React + TypeScript + Vite frontend
- [x] Tauri 2 and Rust entry point
- [x] Responsive dashboard and navigation
- [ ] Verify Windows toolchain and desktop build

## Milestone 2 — Device discovery
- Native device-service abstraction and ADB availability check
- Connected device model, Android version and authorization state
- Clear handling for missing drivers, unauthorized devices and disconnections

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

## Non-goals: FRP/account-lock/screen-lock bypass, anti-theft circumvention, exploit-based access, silent destructive operations or universal repair claims.
