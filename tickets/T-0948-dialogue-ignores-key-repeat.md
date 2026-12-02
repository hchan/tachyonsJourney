---
id: T-0948
title: Holding Enter or Space in dialogue advances one line only
kind: bug
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts]
---
## Goal
`DialogueBox.ts` (~207-212) advances on every keydown and never checks `e.repeat`, so a held key skips many lines. When `e.repeat` is true, still preventDefault but do not advance.
## Acceptance
- [ ] Test (fail first): one keydown then three keydowns with `repeat: true` advance exactly one line.
- [ ] `corepack pnpm gate` exits 0.
