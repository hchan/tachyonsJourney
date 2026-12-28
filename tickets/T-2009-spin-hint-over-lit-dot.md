---
id: T-2009
title: Spin pair ring in small windows, clear of Hint and steady during a round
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

Also, from the leak review of T-2005 (by reading `wordsReachRing()`, not seen happening): near the window size where the ring changes sides, a status or rule line that wraps differently could change the height of the words, so the ring might jump between the middle and the side during a round. First check whether it can happen. If it can, change sides only on a resize or a text size change, or leave room for the tallest line.

## Acceptance

- [ ] A test that fails without the change.
- [ ] A picture at 480x270, largest text, with the "up" dot lit, shows it clear of the Hint button.
- [ ] The ring stays on one side through a whole round at window sizes near the change, shown by a test, or a note here says why it cannot jump.

## Notes / DO NOT

- DO NOT change rules, wording, hit areas or focus order.
