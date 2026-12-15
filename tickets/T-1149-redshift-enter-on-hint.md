---
id: T-1149
title: Redshift: Enter on the Hint button must not check the answer
kind: bug
chapter: ch10
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1146]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts, src/game/minigames/hintButton.contract.test.ts]
---
## Goal
T-1146's hint-button contract fails for RedshiftGame: its `keydown-ENTER` handler (bindInput) calls check() unless the target is one of its own cards or controls, so Enter on the shared Hint button (or Close) also counts a miss, and the hint does not toggle cleanly by keyboard. Ignore Enter whose target is any button (for example `ev.target instanceof HTMLButtonElement`). Then remove `minigame-redshift` from KNOWN_FAILING in hintButton.contract.test.ts. Acceptance: the contract passes for redshift without `it.fails`.
