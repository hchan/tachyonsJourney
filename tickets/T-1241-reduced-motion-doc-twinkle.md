---
id: T-1241
title: REDUCED-MOTION.md StoryScene row mentions the star twinkle
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/REDUCED-MOTION.md, src/game/reducedMotionDoc.test.ts]
---
## Goal
onReducedMotionChanged in StoryScene.ts also stops the twinkle tweens and holds stars at 0.8 alpha (covered by StoryScene.test.ts) but the docs row omits it. Add it, and a doc test requiring the StoryScene row to say 'twinkle'. Docs describe only what exists.
