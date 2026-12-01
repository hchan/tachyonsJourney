---
id: T-0490
title: Lint test for mini-game copy in every chapter
kind: task
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/miniGameCopy.test.ts]
---
## Goal
Loop over `CHAPTERS`. Every `miniGame` must have a non-empty `mission`, `howToPlay` and `hint`. The hint must differ from `howToPlay`, stay within about 30 words, and contain no shaming words (fail, lose, wrong, bad, game over). Exempt the ch10 placeholder by id. Test only, no data edits; if real copy breaks a rule, file a `T-new-*` ticket for it.
## Acceptance
- [ ] A fixture with a hint saying "You failed" fails the test.
- [ ] `corepack pnpm gate` exits 0.
