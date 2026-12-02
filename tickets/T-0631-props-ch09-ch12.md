---
id: T-0631
title: Prop ids in the art manifests of ch09, ch11 and ch12
kind: content
status: ready
chapter: all
parent: T-0466
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch12-you-found-me.ts, src/story/chapters/ch09-ch12-art.test.ts]
---
## Goal
Same as T-0630, for these three chapters. Examples: ch11 `distant-star`, ch12 `cosmic-string` (the Phase Transition), ch09 one prop from its beats. Update the expectations in `ch09-ch12-art.test.ts`.
## Acceptance
- [ ] The art test is updated and passes
- [ ] `corepack pnpm gate` exits 0
## Notes / DO NOT
Leave ch10 alone. It is a placeholder until T-0040.
