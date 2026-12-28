---
id: T-new
title: A Title panel that throws while opening leaves nothing behind and reaches the console
kind: bug
status: draft
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal

`openPanelLazy`, `openFactBookLazy` and `openCreditsLazy` in `src/game/scenes/TitleScene.ts` catch a failed load and
a throwing open in one `.catch`. The Title recovers, but the error is swallowed, and an overlay or document key
handler that the panel added before it threw stays behind. Found while building T-2099, which fixed the same for
the Menu in `src/game/shell.ts` (`openOrUndo`). Read from the code; not reproduced in a test.

## Acceptance

- [ ] Failing-first test: a panel that throws after adding its overlay and key handler leaves neither behind.
- [ ] The error from a throwing open reaches the console; a failed load reports what it does today.

## Notes / DO NOT

- `openOrUndo` is private to `shell.ts`. Sharing it means moving it, which needs `shell.ts` in `files`.
- `openExploreLazy` was not checked.
