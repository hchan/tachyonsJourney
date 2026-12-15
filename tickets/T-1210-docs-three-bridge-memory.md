---
id: T-1210
title: THREE-BRIDGE.md: update the memory test helper section
kind: docs
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [docs/THREE-BRIDGE.md]
---
## Goal
Lines about 124-136 predate T-1201, T-1202, T-1207 and T-1208. Describe the materials getter (counted apart from info.memory), sprites, textures inside ShaderMaterial uniforms, and the recipe step that checks materials rose before shutdown and fell back after. Name src/game/Director.memory.test.ts and src/game/testing/fakeSceneManager.ts among the helper users. Match the header comments in src/three/testing/memoryRenderer.ts. Docs describe only what exists. Acceptance: pnpm test passes including docs-links.
