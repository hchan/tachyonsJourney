---
id: T-0630
title: Prop ids in the art manifests of ch05-ch08
kind: content
status: ready
chapter: all
parent: T-0466
priority: normal
size: M
model: sonnet
depends: []
files: [src/story/chapters/ch05-goldilocks-zone.ts, src/story/chapters/ch06-circle-of-life.ts, src/story/chapters/ch07-a-planet-called-earth.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch05-ch08-art.test.ts]
---
## Goal
Fill `art.props` (`{id, slot}`) from each chapter's own beats. Examples: ch05 `goldilocks-planet`, ch07 `earth`, ch08 `acorn` and `acorn-tree`; ch06 takes one prop from its beats. Use kebab-case ids that match the future art-catalog names.
## Acceptance
- [ ] The new test pins all four `art` objects
- [ ] `corepack pnpm gate` exits 0
## Notes / DO NOT
Data only. Do not touch facts or text.
