---
id: T-0233
title: Wire FatalMessage and safeStorage into main.ts
kind: feature
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0098, T-0222]
files: [src/main.ts]
---

## Goal
main.ts reads window.localStorage directly (about line 42) and has no crash screen. Use safeStorage() for the save store and show FatalMessage when the game cannot boot (no WebGL, Phaser throws) or on an uncaught error before the first scene. No network, no analytics.

## Acceptance
- [ ] Blocking localStorage (throwing getter) still boots with an in-memory store.
- [ ] A forced boot error shows the FatalMessage alert once.
- [ ] Gate green.
