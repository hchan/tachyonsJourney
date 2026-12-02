---
id: T-0545
title: Ch11 uses the cosmic-web backdrop
kind: content
status: ready
chapter: ch11
parent: T-0466
priority: normal
size: S
model: sonnet
depends: [T-0544]
files: [src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch09-ch12-art.test.ts, src/story/chapterArt.test.ts]
---
## Goal
Change `ch11.art.backdrop` from `galaxies` to `cosmic-web`.
## Acceptance
- [ ] Fails first: the art test expects `cosmic-web` for ch11.
- [ ] `corepack pnpm gate` exits 0.
