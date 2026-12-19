---
id: T-1612
title: Ch12 procedural wormhole backdrop
kind: feature
chapter: ch12
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1610]
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts, src/story/chapters/ch12-you-found-me.ts, docs/MINIGAMES.md, src/story/chapterArt.test.ts, src/story/chapters/ch09-ch12-art.test.ts, docs/THREE-BRIDGE.md, docs/story/CHAPTERS.md]
---
## Goal
docs/MINIGAMES.md:89 marks the 3D string and wormhole as planned, and docs/art/ASSET-LIST.md:57,59 lists both as procedural. Ch12 reuses `bigbang-glow`. Add a `wormhole` backdrop id in backdrops.ts: a slow tunnel of rings with one thin glowing string line, calm colours, no flashes, still (no motion) under reduced motion, textures 512 px or less. Set ch12's `art.backdrop` to `wormhole` and update the MINIGAMES.md line to describe what now exists. Follow `.claude/rules/three-render.md`: dispose every geometry, material and texture.
## Acceptance
- Fails first: backdrops.test.ts checks `BACKDROP_IDS` contains 'wormhole' and that building then disposing it returns `renderer.info.memory` (or the test's existing stand-in) to its baseline.
- Gate green. three-disposal-reviewer and code-reviewer run before landing.
