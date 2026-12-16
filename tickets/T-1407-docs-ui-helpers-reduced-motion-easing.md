---
id: T-1407
title: Docs catch up with SaveWarning (T-1402) and the backdrop ease (T-1401)
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/UI-HELPERS.md, docs/THREE-BRIDGE.md, docs/REDUCED-MOTION.md]
---
## Goal
Found by the code-reviewer. Docs describe only what exists.

1. `docs/UI-HELPERS.md` (about lines 54 to 58): SaveWarning has a `focusin` listener on its root as well as the button listener. The status text appears about 100 ms after the notice is added. On dismiss, focus returns to the element that had it just before the Dismiss button. Read `src/game/ui/SaveWarning.ts` and state this.
2. `docs/THREE-BRIDGE.md` (about line 39) says the backdrop "holds still" under reduced motion. It is still from the first frame if the setting is already on at construction. Turning it on mid-run eases rotation and fade to rest over about 0.5 s (`FADE_EASE_SECONDS` in `src/three/stages/backdrops.ts`). Say so.
3. `docs/REDUCED-MOTION.md`: add the same line about runtime toggles easing.

Run the docs-reviewer afterwards.
