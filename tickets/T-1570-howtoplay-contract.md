---
id: T-1570
title: Contract test - every mini-game shows its real howToPlay
kind: task
chapter: all
status: draft
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1567, T-1568, T-1569]
files: [src/game/minigames/howToPlay.contract.test.ts, docs/TESTING.md]
---
## Goal
Copy the `realSpec`/`textShown` pattern from realSpec.contract.test.ts: every id in `MINIGAME_SCENES`, run with its real chapter spec, shows `spec.howToPlay` right after `create()`. Include a stub scene that hides the line, to prove the test can fail. Add the TESTING.md line that tools/ci/testing-doc.test.ts requires for each contract file.
## Acceptance
- Fails first: the stub scene fails the check.
- The gate is green.
