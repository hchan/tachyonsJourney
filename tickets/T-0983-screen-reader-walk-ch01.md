---
id: T-0983
title: Screen-reader walk of chapter 1
kind: test
chapter: ch01
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/screenReaderChapter.test.ts]
---
## Goal
Using keyboard only, every ch01 dialogue line, fact title and mission line reaches DOM text or the single live region, in order, with no canvas-only text.
## Acceptance
- [ ] The test fails if a line id is removed from the DOM path (prove it with a temporary local mutation and restore it).
- [ ] If a real gap shows up, file a `tickets/T-new-*.md` ticket; don't fix it here.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Read `src/game/minigames/testing/sceneHarness.ts` and `src/game/keyboardChapter.test.ts` but don't edit them (T-0964 owns the harness).
