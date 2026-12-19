---
id: T-1540
title: MINIGAME-PLAN shows the force game as built in ch09 (docs:planned is red)
kind: docs
chapter: ch09-smartest-man
status: ready
priority: high
size: S
model: opus
parent: none
depends: []
files: [docs/story/MINIGAME-PLAN.md]
---
## Goal
T-0054 is done, so `docs:planned` fails on docs/story/MINIGAME-PLAN.md lines 22 and 59, which still list Use the Force as a planned bonus. Replace the bonus row with a ch09 `ch09.force` row (force-push, `minigame-force`, built, wired), add `force/` to the scene table, count it among the extra chapter mini-games, and update the build-status line.
## Acceptance
- `node tools/ci/docs-planned.ts` (or the gate's docs:planned step) passes; the gate is green.
