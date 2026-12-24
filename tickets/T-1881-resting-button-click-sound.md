---
id: T-1881
title: A resting button makes no click sound
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1877]
files: [src/game/audio/cueRouter.ts, src/game/audio/cueRouter.test.ts]
---
## Goal
Found in T-1877. After a win in `ch05.game` or `ch07.game` the bar's buttons are marked `aria-disabled="true"` and dimmed, but pressing one still plays the click sound: `cueRouter.ts` plays it for any button.

## Acceptance
- [ ] A click on a button with `aria-disabled="true"` plays no click sound. A test that fails without the change covers this.
- [ ] A click on any other button still plays it.
- [ ] Gate green.

## Notes / DO NOT
- Check the other places that set `aria-disabled` first: the change applies to all of them.
