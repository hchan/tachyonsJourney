---
id: T-1601
title: Finish moves focus to the mission line even when no hint button exists
kind: code
chapter: none
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/afterFinish.contract.test.ts]
---
## Goal
In `MiniGameScene.syncHintButton` the `blurIfHidden()` call sits after `if (!b) return;`, so a win or skip before any hint button was made never rescues focus from a control the finish hid (T-1591 review nit). Move the finished-focus rescue above the early return so it runs whether or not the hint button exists. Also drop the redundant `?.` on `this.missionLine?.focus()` inside `blurIfHidden` (the guard above already checks it). No behaviour change when the hint button exists.
## Acceptance
- Fails first: a new case in afterFinish.contract.test.ts finishes a game with focus on a control inside a hidden ancestor and no hint button created, and expects focus on the mission line. If no such state can exist (for example the panel is never shown without a hint button), say so in the report, make only the move and the `?.` cleanup, and keep the existing 36 combos green.
- Gate green. code-reviewer and three-disposal-reviewer run before landing.
