# Contributing

- Prefer small, reviewable changes.
- Keep device operations behind typed service interfaces.
- Separate presentation, device access and persistence.
- Validate external input and device-operation arguments.
- Surface actionable errors without leaking sensitive device data.
- Add tests for new behavior and regression fixes.

## Safety
- Device operations must be authorized, documented and visible.
- Never implement account-lock, FRP, anti-theft or screen-lock bypass.
- Destructive actions require a clear preview and separate confirmation.
- Never pass arbitrary AI-generated text to a shell or process executor.
- Do not transmit device files, identifiers or personal data without informed consent.

Use TypeScript strict mode. Keep secrets out of source control.
