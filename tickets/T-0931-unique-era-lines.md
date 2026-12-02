---
id: T-0931
title: Give ch04 its own era line
kind: content
status: ready
chapter: ch04
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/eras.test.ts]
---
## Goal
Ch03 and ch04 share the era "A younger star, billions of years after the first ones", which will show twice on the opening card (T-0926). Give ch04 a distinct era (draft for owner), for example "Light leaving the star, minutes from the nearest planet". Must be accurate for ch04's story (Garry escaping the star as light). Main session runs science-fact-checker and dialogue-tone-editor.
## Acceptance
- [ ] Fails first: new `eras.test.ts` checks that all 12 `era` strings in `CHAPTERS` are unique and 60 characters or fewer.
- [ ] `corepack pnpm gate` exits 0.
