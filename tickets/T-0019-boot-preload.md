---
id: T-0019
title: Boot and Preload scenes
kind: feature
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0008]
files: [src/game/scenes/BootScene.ts, src/game/scenes/PreloadScene.ts]
---
## Goal
Load the asset list with a progress bar; wait for fonts; start audio only after the first tap.

## Acceptance
- [ ] No 404s in the console on `pnpm dev`.
