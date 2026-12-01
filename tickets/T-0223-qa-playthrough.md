---
id: T-0223
title: QA playthrough with memory baseline
kind: ci
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0221, T-0222]
files: [tools/qa/suites/playthrough.ts, tools/qa/helpers.ts]
---
## Goal
QA plan: Opus, 2026-11-30. Raw CDP over Node 22's built-in WebSocket: no new dependency. Browser rules: the runner launches its OWN headless Chrome (--remote-debugging-port=0 + DevToolsActivePort, own throwaway profile, --mute-audio, --autoplay-policy=user-gesture-required); never attaches to an existing browser; kills only the PID it started; ignore ports 9222/9333. Never /tmp.
Port the playthrough from pt.mjs (--reduced, --seed-save, stuck timer). Use __tjProbe.scenes() for position, DOM checks as fallback. Record memory() before each chapter and after leaving it; report a bug if geometries or textures do not return. 20 Title enter/exit cycles: exactly one WebGL context.

## Acceptance
- [ ] `qa play --reduced` reaches the ending.
- [ ] A scratch run with one disposal removed fails; record the output in the commit body.
- [ ] `corepack pnpm gate` green.
