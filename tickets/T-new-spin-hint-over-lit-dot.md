---
id: T-new
title: Spin pair lit up dot dips under Hint at 480x270 with the largest text
kind: bug
status: draft
chapter: ch01
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts]
---

## Goal

In a 480x270 window at the largest text size, the side ring's lit "up" dot reaches a few pixels under the Hint button. Keep the dot clear of it, for example by setting the side ring a little lower.

Seen in headless Chrome while building T-2005; T-2005 did not change the side ring's place.

## Acceptance

- [ ] A test that fails without the change.
- [ ] A picture at 480x270, largest text, with the "up" dot lit, shows it clear of the Hint button.

## Notes / DO NOT

- DO NOT change rules, wording, hit areas or focus order.
