---
id: T-0227
title: docs/PLAYTEST.md
kind: docs
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0223, T-0224]
files: [docs/PLAYTEST.md, docs/README.md]
---
## Goal
QA plan: Opus, 2026-11-30. Raw CDP over Node 22's built-in WebSocket: no new dependency. Browser rules: the runner launches its OWN headless Chrome (--remote-debugging-port=0 + DevToolsActivePort, own throwaway profile, --mute-audio, --autoplay-policy=user-gesture-required); never attaches to an existing browser; kills only the PID it started; ignore ports 9222/9333. Never /tmp.
How to run each suite, the browser safety rules, where output goes, how to refresh baselines. Add the manual device pass from T-0096 (iPhone fps, real rotation) and a kid playtest script for T-0045. Link from docs/README.md.

## Acceptance
- [ ] Every command in the doc runs as written; unbuilt items marked (planned).
- [ ] `corepack pnpm gate` green.
