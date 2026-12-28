---
id: T-2036
title: A mini-game that loads behind the Menu leaves the focus in the Menu
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts]
---

## Goal

From T-1952. `startLate` in `src/game/scenes/lazyScenes.ts` starts a scene and then pauses it, so `create()` runs with the Menu open. Every lazy mini-game focuses a control in `build()`, and so does `PlaceholderMiniGame`. `PauseMenu` ignores Escape and Tab while the focus is outside it. Certain from the code, not yet seen in a browser.

One shared fix in `MiniGameScene`: if a dialog is open during `create()`, the focus stays where it was, and the control the game chose gets it when the last dialog closes.

## Acceptance

- [ ] Reproduced in headless Chrome on the old code by holding the scene's chunk (`Fetch.enable` from a scratch script), and gone on the new code, for a normal game and for the placeholder.
- [ ] Failing-first tests: the focus stays in the dialog, then moves to the game's control when it closes; shutdown with the dialog open leaves no watcher behind; two restarts work.
- [ ] A win while a dialog is open still ends with the focus on Keep going, and its waiting time is as before.
- [ ] With no dialog open nothing changes.
- [ ] Every `*.contract.test.ts` under `src` passes.

## Notes / DO NOT

- `focusAfterDialogs` already watches for dialogs closing, but has one watcher slot and resets `keepWaitFrom`. A comment in `init()` explains why another scene event listener breaks two games.
- If the focus was on the page body before, blur the control instead of focusing the body.
- No change to any single game, wording or layout.
