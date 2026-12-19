---
id: T-1574
title: String game shows its spec howToPlay line
kind: task
chapter: ch12
status: draft
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1570]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts, src/game/minigames/howToPlay.contract.test.ts, docs/TESTING.md]
---
## Goal
StringGame never renders `spec.howToPlay` (found by T-1570). Show it as DOM text, as ZoneBandGame does, then empty `EXEMPT` in howToPlay.contract.test.ts and drop the exemption sentence in TESTING.md.
## Acceptance
- ch12.game passes the howToPlay contract with no exemption.
- The gate is green.
