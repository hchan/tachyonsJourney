---
id: T-2005
title: Spin pair words cross the ring and faces at 640x360
kind: bug
status: draft
chapter: ch01
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts]
---

## Goal

In a 640x360 window at normal text size, the spin pair game's how-to lines are drawn over the ring, the Girl Tachyon and Tachyon. Make the words and the drawing fit without crossing.

Seen in headless Chrome pictures taken while building T-1994, in both the normal and the high-contrast look, including games started in that mode. T-1994 changed no layout code.

## Acceptance

- [ ] A test that fails without the change.
- [ ] Pictures at 640x360 (normal and largest text) and 1280x720 show no words over the ring or either face.

## Notes / DO NOT

- DO NOT change rules, wording, hit areas or focus order.
