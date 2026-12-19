---
id: T-1544
title: docs/story/CHAPTERS.md ch09 howToPlay row matches the new key text
kind: docs
chapter: ch09-smartest-man
status: ready
priority: low
size: S
model: sonnet
parent: none
depends: [T-1539, T-1542, T-1538]
files: [docs/story/CHAPTERS.md]
---
## Goal
Line ~56 still has the old Keys sentence. Replace it with the text now in src/story/chapters/ch09-smartest-man.ts ("Keys: M adds dark matter and N takes one away, E adds dark energy and R takes one away, Enter mixes.").
## Acceptance
- The row equals the chapter data. The gate is green.
- Also the ch04 howToPlay row (~l.51): replace it with the text now in src/story/chapters/ch04-escape-into-the-vacuum.ts ("Pick Garry out by his colour: green. Click or tap him, or press his number key. Garry is also the only star-shaped particle."). Added after T-1538 landed.
