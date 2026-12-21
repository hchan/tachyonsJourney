---
id: T-1719
title: Test the whole dev mini-game jump in boot
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1717]
files: [src/game/boot.test.ts]
---
## Goal
`boot.test.ts` (~117-128) only counts READY hooks for `?minigame=`. Nothing checks that `director.startMiniGame(chapterId)` runs after READY, that the chapter list is swapped for the one-step copy (`boot.ts` ~124-127), or that a warning fires when the chapter has no mini-game (`boot.ts` ~162-163).

## Acceptance
- [ ] Tests for the three behaviours above, using the existing boot test fakes.
- [ ] Fails first: for each new test, break the line it covers locally, see it go red, restore it. Report which lines.
- [ ] `corepack pnpm test`, typecheck, lint, depcruise pass.

## Notes / DO NOT
- Test file only. If `boot.ts` needs a change to be testable, STOP and report.
