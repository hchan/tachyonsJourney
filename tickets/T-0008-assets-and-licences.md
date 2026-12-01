---
id: T-0008
title: Copy legacy assets to public/assets with a licence manifest and test
kind: task
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0005]
files: [public/assets/**, public/assets/LICENSES.md, src/game/assets.ts, tests/licenses.test.ts]
---
## Goal
Copy the two tachyon sprite strips, redBall, blueBall, particle.png, the music and three sfx, STONB___.TTF and the Tangerine fonts from legacy/android/assets. Skip badlogic.jpg, .fnt, blender/, .p files. Every file gets a LICENSES.md row; the music and Stoney Billy font are marked UNKNOWN.

## Acceptance
- [ ] A test fails on any file without a row and lists UNKNOWN rows.
