---
id: T-1043
title: Check KEYBOARD.md covers every mini-game id
kind: test
chapter: none
parent: none
status: normal
priority: src/game/keyboardDoc.test.ts
size: S
model: sonnet
depends: []
files: [Every key of MINIGAME_SCENES (src/game/scenes/minigameMap.ts) must appear as a backticked id in the Mini-games table of docs/KEYBOARD.md, and every panel the Escape row names must exist under src/game/ui. Fail-first: run the helper against a copy of the doc with one id removed and see it reported. If real drift exists, report it instead of editing docs (add docs/KEYBOARD.md to files by asking the main session).]
---
## Goal


Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state, then passes.
