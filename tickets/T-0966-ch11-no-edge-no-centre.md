---
id: T-0966
title: ch11 says space has no edge and no centre (README beat)
kind: content
chapter: ch11
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch11-war-within-the-universe.test.ts]
---
## Goal
README (~198) says "no edge and no centre"; `ch11.beyond.1` (~78) says only "No edge". Draft for owner (best-idea): "There was no edge, and no centre either. Space was stretching everywhere at once." Adjust the existing line, ≤ 25 words, UK spelling, keep its tag consistent. If the ch11 test file has another name, use the existing ch11 test file.
## Acceptance
- [ ] Test (fail first): ch11.beyond.1 mentions both edge and centre.
- [ ] `corepack pnpm gate` exits 0. Main session runs science-fact-checker and dialogue-tone-editor.
