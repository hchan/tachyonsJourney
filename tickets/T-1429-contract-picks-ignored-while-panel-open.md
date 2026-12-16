---
id: T-1429
title: Contract test: no mini-game accepts picks while its attempt panel is open
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1427]
files: [src/game/minigames/panelOpenInput.contract.test.ts, src/game/minigames/contractIds.test.ts]
---
## Goal
For every game in `MINIGAME_SCENES`: force a miss, click each enabled overlay button except the panel's own, then assert no second fail, no win and Skip still hidden. A game may be exempt only with a written reason (pointer-only games such as Dodge). Edit contractIds.test.ts only if the new file must be listed there.
Fails first: add a stub game without the guard inside the test and confirm the check fails on it; real games pass once T-1427 has landed.
