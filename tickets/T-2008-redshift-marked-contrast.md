---
id: T-2008
title: In high contrast the redshift game loses the dashed border on marked cards
kind: bug
status: ready
chapter: ch10
parent: T-1970
priority: normal
size: S
model: sonnet
depends: [T-2000]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---

## Goal

After a missed Check, `ch10.redshift` draws a 6px dashed border on the two cards its hint names. In high contrast the `button { border: 2px solid #ffffff !important; }` rule in `index.html` beats the inline style, so a marked card looks like any other card. The status line and the card's label still name it. A game started in high contrast does the same. Seen in pictures taken for T-2000.

## Acceptance

- [ ] In high contrast, the two named cards look different from the others without relying on colour, checked by screenshot after a missed Check.
- [ ] A test that fails without the change.
- [ ] From the T-2000 leak review: a test that the strips picture is re-pointed after a high contrast switch (the fake `setTexture` does nothing today), and one that switches after shutdown and restart, then counts pictures and textures.

## Notes / DO NOT

- The chosen card keeps its ring through the `aria-pressed` box-shadow rule.
- A change to the border width in high contrast affects the layout: check `fit()` in a small window.
