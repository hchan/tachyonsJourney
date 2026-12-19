---
id: T-1561
title: Contract test - every mini-game honours Try it easier
kind: task
chapter: all
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1556]
files: [src/game/minigames/gentleMode.contract.test.ts, docs/TESTING.md, docs/MINIGAMES.md]
---
## Goal
Every mini-game offers "Try it easier", but no test checks that it changes anything; that is how ForceGame slipped through (T-1556). Add a source-level contract test: each scene in `MINIGAME_SCENES` reads `difficulty` from its init, or is in an exemption list with a reason. Fix TESTING.md's "thirteen games" (the a11y test checks fourteen) and add a line about the new test. Note it in MINIGAMES.md.
## Acceptance
- Fails first, in a copy under ~/.scratch: a planted scene that ignores difficulty fails the test.
- The gate is green.
