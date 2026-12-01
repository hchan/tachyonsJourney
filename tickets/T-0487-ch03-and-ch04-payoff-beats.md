---
id: T-0487
title: Ch03 and ch04 payoff beats
kind: content
status: ready
chapter: none
parent: T-0466
priority: high
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch03-ch04-outro.test.ts]
---
## Goal
ch03 ends on `ch03.game` and ch04 ends on `ch04.game`. Add a short closing story beat after each one, as in T-0486. For ch03, Garry is free as a gamma ray. For ch04, Garry is found and they set off together.
## Acceptance
- [ ] The new test fails first, then passes: the last step of each chapter is a `story` step whose beat exists.
- [ ] `corepack pnpm gate` exits 0.
- [ ] The main session runs science-fact-checker and dialogue-tone-editor afterwards.
