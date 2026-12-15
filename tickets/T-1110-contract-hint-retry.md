---
id: T-1110
title: Test: shared mini-game contract checks the hint shows and Try again works
kind: task
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/allGames.contract.test.ts]
---
## Goal
violations() sets hint 'Shared hint' but never checks it appears, and never clicks Try again. Add both: the hint text is in h.domSnapshot() after one counted miss; Try again closes the panel and reports nothing. Read MiniGameScene.ts around line 158 and freeFirstMiss.contract.test.ts first: games with a free first miss show the hint later, so count the miss the way they do. Acceptance: a NoHintStub that hides the hint node is flagged 'no hint after one miss'; real scenes pass. Any real failure goes into a KNOWN_GAPS entry and a follow-up note in the report.
