---
id: T-1986
title: Show where the light started on the redshift strips
kind: feature
status: draft
chapter: ch10
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1958]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---

## Goal

Each strip shows only where the galaxy's line arrives, not how far it has shifted. In round 2 every mark is still in the violet and blue part, so "towards red" may puzzle children. Add a faint dashed line at the round's starting wavelength (`restNm`), at the same place on every strip, so the gap between the two lines is the shift. Suggested by the science check of T-1958.

Draft caption: "Dashed line: where the line starts, before its light is stretched." (`established`)

## Acceptance

- [ ] The dashed line sits at `restNm` on every strip, in both rounds, and is easy to tell from the solid marker without colour, also in high contrast.
- [ ] The caption is DOM text and still fits at 1280x720, 640x360 and 480x270, normal and largest text (before and after pictures, opened).
- [ ] science-fact-checker and dialogue-tone-editor have read the caption.
- [ ] A test that fails without the change; everything created is removed on shutdown; gate green.

## Notes / DO NOT

- DO NOT change rules, answers, hit areas or focus order.
