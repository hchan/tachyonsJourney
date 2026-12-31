---
id: T-2106
title: Star barcode mission may sit under Hint and Menu on very narrow windows with largest text
kind: bug
status: dropped
chapter: ch04
parent: none
priority: low
size: S
model: sonnet
depends: [T-2092]
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---

## Goal

Below about 388px wide at the largest text, the shared mission line runs the full width under Hint and Menu
(T-2092). `capMission` in `StarBarcodeGame.ts` overrides its `top` but keeps the full-width padding, so Hint and Menu
may cover mission words. This was calculated from the CSS, not pictured.

## Acceptance

- [ ] Picture it first at a window under 388px wide with largest text. Drop the ticket if nothing is covered.
- [ ] A failing-first test: at this size the mission words are clear of Hint and Menu.
- [ ] Layouts at 480x270 and wider do not change.

## Notes / DO NOT

- Do not shrink the Hint or Menu buttons under 44px.

## Dropped

2026-12-31: Only for windows under about 388px wide with the largest text, and calculated, never seen. Too small a gain for more special-case layout.
