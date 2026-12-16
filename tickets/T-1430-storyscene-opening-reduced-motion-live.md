---
id: T-1430
title: A reduced-motion change during the chapter opening card reaches the DialogueBox
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts]
---
## Goal
`StoryScene.create()` reads `reduced` once; the `play()` closure later builds `new DialogueBox(parent, { reducedMotion: reduced, ... })` with that stale value. While the opening card is up `onReducedMotionChanged` only updates `this.box`, which does not exist yet, so the first line still types out after the player turned reduced motion on. Make `play()` call `this.readReducedMotion()` when it builds the box. Do not touch the card's fade.
Fails first (StoryScene.test.ts): open the card with reduced motion off, set the registry key true, press Continue, expect the new box to get `reducedMotion: true`.
