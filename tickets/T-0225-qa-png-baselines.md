---
id: T-0225
title: PNG diff baselines
kind: ci
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0221, T-0222]
files: [tools/qa/png.ts, tools/qa/png.test.ts, tools/qa/suites/visual.ts, tests/qa/baselines/linux/]
---
## Goal
QA plan: Opus, 2026-11-30. Raw CDP over Node 22's built-in WebSocket: no new dependency. Browser rules: the runner launches its OWN headless Chrome (--remote-debugging-port=0 + DevToolsActivePort, own throwaway profile, --mute-audio, --autoplay-policy=user-gesture-required); never attaches to an existing browser; kills only the PID it started; ignore ports 9222/9333. Never /tmp.
Small PNG reader on node:zlib (8-bit RGB/RGBA, non-interlaced). Per-pixel diff with tolerance and a pixel budget; writes a diff PNG. Only still screens (reduced motion, pause or settings open); mask the 3D canvas. `--update` rewrites baselines; per platform, only Linux committed.

## Acceptance
- [ ] node test catches a 1-pixel change, ignores sub-threshold noise.
- [ ] `corepack pnpm gate` green.
