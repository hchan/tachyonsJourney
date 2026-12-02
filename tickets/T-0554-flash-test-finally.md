---
id: T-0554
title: Review fixes - backdrop flash test always disposes, checks nested rotation
kind: fix
status: ready
chapter: none
size: S
model: sonnet
priority: low
depends: [T-0543]
files: [src/three/stages/backdropFlash.contract.test.ts]
---

## Goal

`three-disposal-reviewer` on T-0543: (1) at about lines 70, 76, 82 `disposeAll` runs after `expect`, so a failing assertion leaks the backdrop; wrap each body in `try { ... } finally { disposeAll(g); }`. (2) about line 88, the reduced-motion snapshot reads only `g.children` rotations; traverse all descendants instead. Do NOT run Prettier outside this file.

## Acceptance

- [ ] A failing assertion still disposes (shown by a quick local check; describe it).
- [ ] Nested rotation change under reduced motion is caught (fails first with a made-up nested spinner).
- [ ] `corepack pnpm gate` exits 0.
