---
id: T-1884
title: Say in MINIGAMES.md that the string waits after the last tug
kind: docs
status: dropped
chapter: ch12
parent: none
priority: low
size: S
model: haiku
depends: [T-1868]
files: [docs/MINIGAMES.md]
---
## Goal
`docs/MINIGAMES.md` says each tug posts a line, "then the glide starts". Since T-1868 the glide, and the first bead's line, start 5 seconds (game time) after the second tug, so the second line can be read. Steering works meanwhile. A skipped opening does not wait.

## Acceptance
- [ ] The `ch12.game` section says this.

## Notes / DO NOT
- Dropped: folded into T-1869.
- DO NOT change code.
