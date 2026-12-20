---
id: T-1697
title: Black hole prop in chapter 6 and asteroid prop in chapter 11
kind: code
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1696]
files: [src/three/assets/propLooks.ts, src/three/assets/propLooks.test.ts, src/story/chapters/ch06-circle-of-life.ts, src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch05-ch08-art.test.ts, src/story/chapters/ch09-ch12-art.test.ts]
---
## Goal
Chapter 6's story ends a big star as a black hole and chapter 11's mini-game is about dodging asteroids, but neither art block shows them. Add `{ id: 'black-hole', slot: 'background' }` to ch06's `art.props` (line 169) and `{ id: 'asteroid', slot: 'foreground' }` to ch11's (line 175). Add looks to `PROP_LOOKS`: `black-hole` a near-black sphere (dark, not pure black, so it reads on a dark backdrop) with a faint violet `capColor` if supported; `asteroid` a grey-brown icosahedron. Update the pinned art-block tests.

## Acceptance
- [ ] Fails first: the art-block tests expect the new props.
- [ ] The T-1696 "every prop id has a look" test still passes.
- [ ] three-disposal-reviewer finds no leak; `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- Edit only the `art` blocks of the chapter files; no story text changes.
