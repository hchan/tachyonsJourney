---
id: T-1409
title: Fix placement and wording of the backdrop easing lines (T-1407 review)
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/REDUCED-MOTION.md, docs/THREE-BRIDGE.md, docs/UI-HELPERS.md]
---
## Goal
Found by the docs-reviewer on T-1407. Check each point against `src/three/stages/backdrops.ts` and `src/game/ui/SaveWarning.ts` first.

1. `docs/REDUCED-MOTION.md:40`: the easing bullet sits in "Not covered" but describes behaviour that exists. Move it to the table or to a short "Backdrop easing" paragraph beside "Backdrop contract test". Say "backdrop groups with a fade or rotation" (only those get an update hook), and call `FADE_EASE_SECONDS` a module constant (not exported).
2. `docs/THREE-BRIDGE.md:39`: split the long sentence; put the easing in its own sentence or point to REDUCED-MOTION.md. The ease is exponential, so say "settles within about a second" or call 0.5 s a time constant, not "holds still" after 0.5 s.
3. `docs/UI-HELPERS.md:59`: say the remembered focus target starts as the element focused when the notice mounted, and `focusin` updates it.
