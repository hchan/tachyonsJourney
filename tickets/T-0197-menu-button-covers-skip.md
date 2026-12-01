---
id: T-0197
title: Menu button covers the Big Bang Skip button
kind: bug
status: ready
chapter: ch01
parent: none
size: S
model: sonnet
depends: []
files: [src/game/shell.ts, src/game/shell.test.ts, index.html]
---
## Goal
Headless playthrough 2026-11-30 (~/.scratch/qa/reduced/002-ch01-she-said-yes-bigbang.png): the Menu button overlaps the Skip button at about (1232,40) on the Big Bang, so Skip cannot be clicked. Move the Menu button so it never overlaps other controls (or give Skip clearance), at normal and Huge text. Also note, as a separate follow-up only if cheap: after the Big Bang ramp the screen drops to dark in one step; fade instead of cutting.

## Acceptance
- [ ] Test: Menu and Skip positions do not overlap.
- [ ] Browser check: Skip is hittable at 1280x720, normal and Huge text.
- [ ] gate green.
