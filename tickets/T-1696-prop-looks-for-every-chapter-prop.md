---
id: T-1696
title: Stand-in prop looks for every prop id the chapters use
kind: code
status: ready
chapter: none
parent: none
priority: high
size: XS
model: sonnet
depends: []
files: [src/three/assets/propLooks.ts, src/three/assets/propLooks.test.ts]
---
## Goal
Five prop ids used in chapter art blocks have no entry in `PROP_LOOKS` (`src/three/assets/propLooks.ts`), so they fall back to `DEFAULT_PROP_LOOK` (a blue icosahedron): `white-dwarf` (ch06), `goldilocks-planet` (ch05), `acorn-tree` (ch08), `blackboard` (ch09) and `distant-star` (ch11). Add a simple look for each, using the existing `PropShape` values and an optional `capColor`:
- `white-dwarf`: small sphere, pale blue-white.
- `goldilocks-planet`: sphere, blue-green.
- `acorn-tree`: cone, leafy green, with a brown `capColor` if that reads as a trunk; otherwise plain green.
- `blackboard`: box, dark slate green.
- `distant-star`: small icosahedron, warm pale yellow.
No saturated red anywhere.

## Acceptance
- [ ] Fails first: a `propLooks.test.ts` case that walks every chapter in the registry and asserts each `art.props[].id` is a key of `PROP_LOOKS`.
- [ ] `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- Do not edit chapter files or the registry. Run three-disposal-reviewer is not needed (data only).
