---
id: T-0213
title: PauseMenu close/hide API and inert pause panel under Settings
kind: code
status: ready
chapter: none
parent: T-0196
size: S
model: sonnet
depends: [T-0196]
files: [src/game/ui/PauseMenu.ts, src/game/shell.ts, src/game/shell.test.ts, src/game/ui/PauseMenu.test.ts]
---
## Goal
1. Give `PauseMenu` real methods: `close({resume})` and `setInert(on)`. Replace the `menu.setVisible(false); menu.setVisible(true)` workaround in `shell.ts` with `close({resume: true})`.
2. While Settings is open over the pause panel, the pause panel must be `inert` (and `aria-hidden`), so screen readers and Tab cannot reach its covered buttons. Remove `inert` when Settings closes.
3. Keep T-0196 behaviour: Done/Escape from Settings opened via pause closes both and resumes. Keep Menu top-right (T-0197) and safe-area padding (T-0209).

## Acceptance
- [ ] Tests with the fake DOM for close(), inert on/off, and the Settings-over-pause flow; `corepack pnpm gate` green.
