---
id: T-new
title: Redshift cards move when marked in the stacked layout
kind: bug
status: draft
chapter: ch10
parent: T-1970
priority: low
size: S
model: sonnet
depends: [T-2008]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---

## Goal

A marked card's border is 4px thicker than a plain one. In the stacked layout the cards have no fixed size, so a missed Check makes them grow and shift. Seen in pictures taken for T-2008:

- 480x270 with the largest text, normal and high contrast: the card row starts at x = -9, so the first card's left border and the edge of its first word are cut off.
- 640x360 in high contrast: the column gains a scrollbar after the miss and the cards shift by up to 13px.

## Acceptance

- [ ] At both sizes, no card box or word box changes position on a missed Check, or at least none leaves the window.
- [ ] A test that fails without the change.

## Notes / DO NOT

- Keep the thick dashed mark, the chosen card's ring and the keyboard focus outline distinct.
