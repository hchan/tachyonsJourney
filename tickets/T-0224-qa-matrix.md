---
id: T-0224
title: Two-canvas alignment and resolution matrix suite
kind: ci
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0222, T-0223, T-0210]
files: [tools/qa/resolutions.ts, tools/qa/suites/matrix.ts, docs/qa/resolutions.md]
---
## Goal
QA plan: Opus, 2026-11-30. Raw CDP over Node 22's built-in WebSocket: no new dependency. Browser rules: the runner launches its OWN headless Chrome (--remote-debugging-port=0 + DevToolsActivePort, own throwaway profile, --mute-audio, --autoplay-policy=user-gesture-required); never attaches to an existing browser; kills only the PID it started; ignore ports 9222/9333. Never /tmp.
Every size from T-0210 via Emulation.setDeviceMetricsOverride. Per screen: back canvas box equals Phaser canvas within 1 CSS px; Phaser buffer about CSS width x DPR up to the cap; overlays inside the canvas box; buttons >= 44 px. Add a no-WebGL2 case (init script makes getContext('webgl2') return null). Layout only at 4K, never fps; long timeouts. Update the doc's how-to-run and drop its (planned) marks. Replaces T-0096.

## Acceptance
- [ ] `qa matrix` prints a table and exits 0; a scratch alignment break makes it fail.
- [ ] `corepack pnpm gate` green.
