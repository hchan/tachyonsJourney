---
id: T-0666
title: Fact cards list the Word book words they use
kind: feature
status: ready
chapter: all
priority: low
size: S
model: sonnet
depends: [T-0664]
files: [src/game/ui/FactCardView.ts, src/game/ui/FactCardView.test.ts]
---
## Goal
Under a fact card, add a "Words on this card" list: each term found by `termSpans` with its meaning. It is DOM text with no motion and is removed on teardown.
## Acceptance
- [ ] A test fails first: a card that mentions "light-year" lists it, and a card with no terms shows no list.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do NOT run Prettier outside these files.
