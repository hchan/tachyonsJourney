---
id: T-0194
title: Menu button never appears after the Title
kind: bug
status: review
chapter: all
parent: none
size: S
model: sonnet
depends: []
files: [src/game/shell.ts, src/game/shell.test.ts, src/main.ts]
---
## Goal
Headless playthrough 2026-11-30: after New game the Menu button stays display:none in every chapter, so Pause, in-game Settings and Exit to title are unreachable. T-0131 hides it at boot and un-hides on the Title scene's `shutdown`, but `createShell` runs straight after `new Phaser.Game`, when `game.scene.getScene(SceneKey.Title)` may still be undefined, so the listeners are never attached.
Fix: do not depend on the Title scene existing at creation. Attach once the scene manager has the Title (for example on the game's `ready` event, or by listening on the scene manager / game events for scene start and stop), and make the visibility a function of "is the Title the active scene". Keep it hidden on the Title.

## Acceptance
- [ ] Test with a fake game whose getScene returns undefined at creation and the scene later: button hidden on Title, visible after the Title stops, hidden again on return to Title.
- [ ] Listeners removed on destroy. gate green.
- [ ] Owner/browser check: New game -> Menu visible (headless playthrough with ~/.scratch/cdp-playthrough.mjs, own Chrome, --mute-audio).
