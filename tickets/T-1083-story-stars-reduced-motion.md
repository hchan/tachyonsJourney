---
id: T-1083
title: StoryScene: stop star twinkle when reduced motion turns on mid-beat
kind: task
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts]
---
## Goal
drawStars (StoryScene.ts ~118-133) starts endless yoyo tweens when reduced motion is off at create time. onReducedMotionChanged (~152) updates the dialogue box and 3D stage only, so the twinkle keeps running after the player turns reduced motion on. When the setting turns on, stop the star tweens and set a steady alpha (use the current value, 0.8). Turning it off restarts nothing (same rule as TimingRingGame). Fails-first test: toggle the registry value to true, expect no running tweens on the stars. StoryScene.memory.test.ts must still pass. Read node_modules/phaser/skills/scenes/SKILL.md first.
