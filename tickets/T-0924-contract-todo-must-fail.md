---
id: T-0924
title: A new mini-game a11y or reduced-motion problem fails instead of becoming a todo
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0920]
files: [src/game/minigames/a11y.contract.test.ts, src/game/minigames/reducedMotion.contract.test.ts]
---
## Goal
Check first. If a problem found by these contract suites becomes an `it.todo` (around lines 157 and 224), a regression stays green. Allow todo only for ids in an explicit, empty `KNOWN_GAPS` list; anything else must fail. (Depends on T-0920 because that ticket must keep these suites green.)
## Acceptance
- [ ] Fails first: a made-up game with an unnamed button fails the suite instead of showing as a todo.
- [ ] `corepack pnpm gate` exits 0.
