---
id: T-1917
title: The focus ring on a placed fossil card is as faded as the card
kind: bug
status: ready
chapter: ch08
parent: none
priority: low
size: S
model: sonnet
depends: [T-1916]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---
## Goal
A placed card is drawn at `opacity: 0.4`, which also fades its keyboard focus ring, in normal and
high-contrast mode. A placed card can still be focused with Tab, so its ring should be as bright as
the ring on the other cards, while the card still looks placed. Seen in screenshots while building
T-1916.

## Acceptance
- [ ] With the keyboard, the focus ring on a placed card is at full strength.
- [ ] A test that fails without the change.
- [ ] Before and after screenshots at normal and largest text, with and without high contrast: a placed card still looks placed, and the other cards are unchanged.
- [ ] Gate green.

## Notes / DO NOT
- Do not change wording or card order.
