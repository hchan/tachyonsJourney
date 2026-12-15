---
id: T-1043
title: Check KEYBOARD.md covers every mini-game id
kind: test
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/keyboardDoc.test.ts]
---
## Goal
Every key of MINIGAME_SCENES (src/game/scenes/minigameMap.ts) must appear as a backticked id in the Mini-games table of docs/KEYBOARD.md, and every panel the Escape row names must exist under src/game/ui. Fail-first: run the helper on a copy of the doc with one id removed. If real drift exists, report it rather than editing the doc.

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state, then passes.
