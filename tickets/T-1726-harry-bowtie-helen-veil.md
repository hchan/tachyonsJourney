---
id: T-1726
title: Harry wears a bowtie and Helen a veil on stage
kind: art
status: ready
chapter: ch02-lost-and-alone
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/three/cast/castLooks.ts, src/three/cast/castMaterial.ts, src/three/cast/castLooks.test.ts, src/three/cast/castMaterial.test.ts]
---
## Goal
Harry and Helen the Hydrogen marry, but on stage they are two plain orbs. Add an `accessory` to cast looks (`'bowtie' | 'veil' | undefined`) and draw it in the cast shader with one new uniform `uAccessory` (an int or float code). Harry gets the bowtie, Helen the veil; others unchanged.

## Acceptance
- [ ] Fails first: `castLooks.test.ts` asserts Harry's look has `accessory: 'bowtie'` and Helen's `'veil'`; `castMaterial.test.ts` asserts `uAccessory` is set from the look and is 0 for cast without one.
- [ ] No new textures, geometries or render targets: the accessory is drawn in the existing fragment shader. Disposal tests stay green.
- [ ] Veil is pale (no saturated red); bowtie uses an existing palette colour.
- [ ] Gate: pc-secrets, test, typecheck, lint, depcruise.

## Notes / DO NOT
- Read `.claude/rules/three-render.md`. three-disposal-reviewer runs after landing.
