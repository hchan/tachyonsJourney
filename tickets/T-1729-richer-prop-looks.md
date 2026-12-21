---
id: T-1729
title: Richer procedural prop looks
kind: art
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/three/assets/propLooks.ts, src/three/assets/propLooks.test.ts]
---
## Goal
Props share a few flat looks. Give each prop look a second colour and a simple pattern code (bands, spots or rim) that the existing prop material already accepts, or add only data fields if the material has no slot yet (then file a followup).

## Acceptance
- [ ] Fails first: `propLooks.test.ts` asserts every prop look has a distinct `(colour, accent)` pair and no saturated red accents (hue 345-20°, saturation > 70%).
- [ ] Gate: pc-secrets, test, typecheck, lint, depcruise.

## Notes / DO NOT
- Data only; if a shader change is needed, STOP and report a followup.
