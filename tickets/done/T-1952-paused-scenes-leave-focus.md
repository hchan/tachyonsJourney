---
id: T-1952
title: A scene that starts paused leaves focus in the pause menu
kind: bug
status: dropped
chapter: all
parent: none
priority: normal
size: M
model: sonnet
depends: []
---

## Goal

T-1948 keeps a pause pressed while a scene loads, and stops the trailer taking the focus from the
open menu. Other lazy scenes still focus their own controls while they are being created, before the
pause is applied. Found by reading the code, not reproduced:

- `src/game/scenes/setpieces/WormholeScene.ts` focuses Skip.
- `src/game/ui/EndingChoicePanel.ts` focuses its first button.
- Mini-games that focus a control while building (for example `FusionGame.ts`), and
  `PlaceholderMiniGame.ts`, which also stands in for a mini-game whose file failed to load.

With the focus outside the menu, Escape and Tab no longer act on it. Each of these should leave the
focus alone while another dialog is open, and take it on the scene's `resume` event, as
`TrailerScene` does.

## Acceptance

- [ ] Tests that fail without the change, one per scene touched.
- [ ] Reproduced, or ruled out, in headless Chrome by delaying the scene's chunk.

## Notes / DO NOT

- DO NOT change any wording.
- List the `files:` and split the ticket before marking it ready.
- Related edge, also not reproduced: `FusionGame.preload` queues an image only if Preload failed to
  load it. The scene is then still loading when `lazySceneRunner` applies the pause, so Phaser
  ignores that pause.

## Dropped

Split into T-2036 (all mini-games) and T-2037 (wormhole and ending choice).

Left out: the `FusionGame.preload` edge. It is real in the code, but needs a failed image, a slow retry and the Menu opened during that retry.
