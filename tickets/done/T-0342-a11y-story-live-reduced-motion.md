---
id: T-0342
title: "A11y: StoryScene follows reduced-motion changes made mid-story"
kind: feature
status: done
chapter: none
parent: T-0044
size: S
model: sonnet
depends: [T-0341]
files: [src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts, tickets/done/T-0342-a11y-story-live-reduced-motion.md]
---
## Goal
Part C of the T-0044 accessibility pass. StoryScene reads `reducedMotion` (registry, else the OS setting) only when it creates the DialogueBox. If the player turns reduced motion on in the settings panel during a story, the typewriter keeps running.
- Listen for `this.registry.events` `changedata-reducedMotion` (use `STORY_REDUCED_MOTION_KEY`) and call `this.box?.setReducedMotion(value)` (added in T-0341).
- Remove the listener on scene `shutdown`. The scene must survive starting twice without registering the listener twice.

## Acceptance
- [ ] Tests (fail before the change): changing the registry value mid-line finishes the line; after shutdown, a registry change does not reach the old box; after starting twice, there is one listener.
- [ ] `corepack pnpm gate` passes.
