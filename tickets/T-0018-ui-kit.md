---
id: T-0018
title: UI kit: web fonts, DOM DialogueBox, FactCardView
kind: feature
status: ready
chapter: all
parent: none
size: S
model: sonnet
depends: [T-0006, T-0008]
files: [src/game/ui/fonts.ts, src/game/ui/DialogueBox.ts, src/game/ui/FactCardView.ts]
---
## Goal
Load fonts before showing text; DialogueBox is DOM text with a typewriter reveal, skip, auto-advance and size setting; FactCardView shows title, body and the tier label (established, best idea, what-if).

## Acceptance
- [ ] gate passes; screen-reader text present.
