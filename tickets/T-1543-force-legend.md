---
id: T-1543
title: Force game shows a one-line legend for the dot and cross symbols
kind: code
chapter: ch09-smartest-man
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1534]
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---
## Goal
Owner decision (2026-12-19): add a legend as DOM text inside the `[data-force-ui]` root, under the wire: "● means coming out of the screen at you. ✕ means going into the screen." (draft wording approved; match the glyphs to the ones the scene actually draws). Only show it when a round uses the out/in symbols if that is easy; otherwise always show it. Remove it on shutdown with the rest of the UI. Do not change other text or button names.
## Acceptance
- Fails first: a test that the legend text is present in the force UI after build() and gone after shutdown.
- The main session runs science-fact-checker and dialogue-tone-editor on the line after landing.
- The gate is green. Fails-first proof only in a copy under ~/.scratch, never in place.
