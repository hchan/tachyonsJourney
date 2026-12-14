---
id: T-0372
title: "Settings controls are at least 44 px with a sticky Done row (supersedes T-0244)"
kind: code
status: done
chapter: none
size: S
model: sonnet
depends: []
files: [src/game/ui/SettingsPanel.ts, src/game/ui/SettingsPanel.test.ts, tickets/done/T-0372-settings-touch-targets.md]
---
## Goal
The settings controls are 1.5rem (SettingsPanel.ts ~91-92), which is too small for children's fingers. Do what draft T-0244 describes: every control and button has a hit area of at least 44x44 CSS px; the panel scrolls when the screen is short; the Done row stays visible (sticky).

## Acceptance
- [ ] A test (fail first) checks the min sizes in the styles and the sticky Done row.
- [ ] `corepack pnpm gate` passes.
