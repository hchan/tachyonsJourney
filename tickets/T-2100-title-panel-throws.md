---
id: T-2100
title: The Title reports a panel that throws while opening to the console
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts, src/game/scenes/TitleScene.lazyCredits.test.ts]
---

## Goal

`openPanelLazy`, `openFactBookLazy` and `openCreditsLazy` in `src/game/scenes/TitleScene.ts` catch a failed load and
a throwing open in one `.catch`. The Title recovers, but the error is swallowed. T-2099 made the Menu in
`src/game/shell.ts` report it, and made the Settings and Fact book panels remove their own overlay and listeners
when opening throws, so nothing is left behind for those two. Read from the code; not reproduced in a test.

## Acceptance

- [ ] Failing-first test: the error from a throwing open reaches the console.
- [ ] A failed load reports what it does today.

## Notes / DO NOT

- The Credits, chapter picker and Explore panels were not checked for leftovers after a throwing open.
