---
id: T-1536
title: SpinPair (ch01) and Fusion (ch02) games honour high contrast
kind: code
chapter: none
status: ready
priority: normal
size: M
model: sonnet
parent: none
depends: []
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts, src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts]
---
## Goal
Dodge and Barcode read `data-high-contrast` once in build(); SpinPair (ring 0x8a8aa8, ~l.240) and Fusion use fixed colours. Read the attribute the same way (`document.documentElement?.getAttribute('data-high-contrast') === 'true'`) and, when on, draw with white or bright-yellow strokes of at least 3 px on the dark background. In Fusion, if Harry and Helen (or any two kinds the player must tell apart) differ only by colour, also give them a shape or outline difference in high contrast. Normal mode unchanged. No text changes.
## Acceptance
- Fails first: per scene, a test that high contrast changes the stroke colour/width used (mock graphics calls as the existing Dodge/Barcode tests do).
- The gate is green. Fails-first proof only in a copy under ~/.scratch, never in place.
