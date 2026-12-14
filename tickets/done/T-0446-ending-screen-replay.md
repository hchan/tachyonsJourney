---
id: T-0446
title: Ending screen: found list and "Try another ending"
kind: feature
status: done
chapter: ch12
parent: T-0441
size: S
model: sonnet
priority: high
depends: [T-0445]
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts]
---

## Goal

Show the found list (from T-0444), a "Try another ending" button that calls the Director's `tryAnotherEnding()`, and "Back to title". All text is DOM buttons.
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first (focus order, teardown)
- [ ] `corepack pnpm gate` exits 0
- [ ] code-reviewer passes

## Also covers T-0492

Same files: read tickets/done/T-0492-ending-screen-try-another.md and do its scope here too (a "try another ending" control on the ending screen calling Director.tryAnotherEnding(), and the found-endings list).
