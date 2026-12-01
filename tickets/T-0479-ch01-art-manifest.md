---
id: T-0479
title: Chapter 1 art manifest
kind: content
status: ready
priority: normal
chapter: ch01
parent: none
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/art.test.ts]
---
## Goal

Give ch01 an `art` manifest: the `bigbang-glow` backdrop, with `tachyon` and `tera` as cast. Use only ids that already exist on master. The art shows on the story beats only, not over the Big Bang set piece (`setpieceId: 'bigbang'`). Update `art.test.ts` so it checks that ch01 has art.

## Acceptance

- [ ] Tests fail first, then pass.
- [ ] `corepack pnpm gate` exits 0.

## Notes / DO NOT

Do not touch `chapterArt.test.ts` or `types.ts`. Do not change any ch01 story text.
