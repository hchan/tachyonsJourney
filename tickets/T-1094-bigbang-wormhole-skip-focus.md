---
id: T-1094
title: Big Bang and wormhole: focus Skip, release focus on teardown
kind: task
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: [T-1089]
files: [src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/WormholeScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts, src/game/scenes/setpieces/WormholeScene.test.ts]
---
## Goal
createDom() adds a Skip button but never focuses it, and there is no keyboard handling, so a keyboard user must Tab to Skip while the animation runs; on teardown the focused button is removed and focus drops to the body. Focus Skip once created (after the first frame, or ignore auto-repeated key presses, so a held Space or Enter from the previous screen cannot skip at once, see T-0968) and blur it before removing it on teardown. Fails-first tests: after create(), document.activeElement is the Skip button; after shutdown, focus is not on a removed node. Read node_modules/phaser/skills/scenes/SKILL.md and input first. Depends on T-1089 (same files).
