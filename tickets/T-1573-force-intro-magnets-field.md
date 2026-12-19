---
id: T-1573
title: Force intro says "the magnet's field", not "its magnetic field"
kind: content
chapter: 9
status: ready
priority: low
size: XS
model: sonnet
parent: none
depends: [T-1567]
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch09-force-text.test.ts]
---
## Goal
The science check of T-1567 found that "Near a magnet, its magnetic field pushes the wire!" can be read as the wire's own field. Recommended wording (owner may veto): "Near a magnet, the magnet's field pushes the wire!" Change only that sentence of the ch09 force `intro`.
## Acceptance
- Fails first: ch09-force-text.test.ts checks the intro contains "the magnet's field" and not "its magnetic field".
- The gate is green.
