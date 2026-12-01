---
id: T-0416
title: Unit tests for the Hydrogen actor
kind: test
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/game/actors/Hydrogen.test.ts]
---

## Goal

`FusionGame.test.ts` mocks Hydrogen, so its tween, tap and destroy code is untested. Add `src/game/actors/Hydrogen.test.ts` using the existing scene harness (read-only). Read node_modules/phaser/skills/tweens and input SKILL.md files first. Test only; if you find a bug, report it, do not fix it.

## Acceptance

- A second `launch` does nothing; `destroy()` mid-flight removes the tween so `onArrive` never fires and removes the tap listener; the orbit follows time, not frame count.
- `corepack pnpm gate` exits 0.
