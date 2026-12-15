---
id: T-1352
title: Star field fallback when WebGL context is lost and not restored
kind: feature
chapter: none
status: ready
priority: normal
size: M
model: sonnet
depends: [T-1350]
files: [src/three/ThreeHost.ts, src/game/scenes/storyStage.ts, src/game/scenes/StoryScene.ts, src/three/ThreeHost.contextEvents.test.ts]
---
## Goal
Today the star fallback runs only when mounting fails. If the context is lost mid-beat and never restored the backdrop stays empty. Add a subscribe/unsubscribe for context changes on ThreeHost; after 2 s lost, StoryScene shows the Phaser star field, fading in (never cutting); on restore it fades back to 3D. Owner decisions (you decide): 2 s timeout, story scene only for now, no flip-flop (stay on stars once shown until the next beat). Unsubscribe via this.events.once shutdown so restarts do not double-register; read node_modules/phaser/skills scenes SKILL.md. Test: subscription removed on shutdown, fade not cut, reduced motion respected. Run three-disposal-reviewer and code-reviewer after landing.
