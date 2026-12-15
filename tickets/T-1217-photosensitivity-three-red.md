---
id: T-1217
title: Photosensitivity scan: cover src/three and more red forms
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/photosensitivity.test.ts]
---
## Goal
Also scan src/three, and catch saturated red written as new Color(1, 0, 0), the word red and rgb(2xx, 0-63, 0-63), not just hex. Red first with a sample of each form, then the real tree. If a real hit appears (cast or ending colour), allowlist it with a reason and report it for the owner; do not change the colour.
