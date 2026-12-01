---
id: T-0222
title: VITE_E2E debug probe
kind: ci
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0152]
files: [src/game/debugProbe.ts, src/game/debugProbe.test.ts, src/main.ts, src/three/ThreeHost.ts, src/three/ThreeHost.test.ts]
---
## Goal
QA plan: Opus, 2026-11-30. Raw CDP over Node 22's built-in WebSocket: no new dependency. Browser rules: the runner launches its OWN headless Chrome (--remote-debugging-port=0 + DevToolsActivePort, own throwaway profile, --mute-audio, --autoplay-policy=user-gesture-required); never attaches to an existing browser; kills only the PID it started; ignore ports 9222/9333. Never /tmp.
When `import.meta.env.VITE_E2E === '1'`, main.ts dynamic-imports the probe, which sets `window.__tjProbe = { scenes(), memory(), boxes(), contexts() }`. memory() is renderer.info.memory or null; boxes() gives CSS rects and buffer sizes of both canvases. Add `peekThreeHost(game)` that returns the existing host or null and NEVER creates one (getThreeHost creates it and would shift the memory baseline). No listeners. Depends on T-0152 only because both edit main.ts.

## Acceptance
- [ ] Vitest: no-op without the flag, installs with it; peekThreeHost never creates a host.
- [ ] A production build has no `__tjProbe` string in dist/.
- [ ] three-disposal-reviewer clean.
- [ ] `corepack pnpm gate` green.
