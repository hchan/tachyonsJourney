---
id: T-0474
title: Docs on how each game and scene reacts to reduced motion
kind: docs
status: ready
priority: normal
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [docs/REDUCED-MOTION.md, docs/README.md]
---
## Goal

Write a table with one row per `onReducedMotionChange` (each mini-game, StoryScene, WormholeScene). Each row says what happens when the setting turns on and when it turns off. The Dodge star-field row describes T-0473 (landed): stars trim or restore live. Add the new doc to the index in `docs/README.md`. Docs describe only what exists.

## Acceptance

- [ ] Every row names a file and method that exists on master (check with grep).
- [ ] `corepack pnpm gate` exits 0.
