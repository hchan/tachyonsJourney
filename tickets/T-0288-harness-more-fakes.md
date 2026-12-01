---
id: T-0288
title: Scene harness fakes the calls mini-games use
kind: test
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/game/minigames/testing/sceneHarness.ts, src/game/minigames/testing/sceneHarness.test.ts]
---
## Goal
T-0082, T-0130 and T-0253 each patched missing fakes inside their tests: add.circle, add.zone, add.image, time.now, tweens.killTweensOf, and DOM replaceChildren, firstElementChild, createElementNS, querySelectorAll. Add them to the harness (keep the API). Do not edit the per-game tests (a later cleanup may drop their local patches).

## Acceptance
- [ ] Harness test exercises each new fake.
- [ ] `corepack pnpm gate` exits 0.
