---
id: T-0601
title: DOM card that shows a chapter recap
kind: feature
status: ready
chapter: all
parent: T-0466
priority: high
size: S
model: sonnet
depends: [T-0600]
files: [src/game/ui/ChapterRecapCard.ts, src/game/ui/ChapterRecapCard.test.ts]
---
## Goal
Add a `ChapterRecapCard` class, built like `FactCardView`.
- It is a `<section>` labelled by its `<h2>` heading, with a `<ul>` of fact titles. Each title shows its tier in words, using `tagLabel` from `FactCardView.ts`.
- All text is DOM text, sized with `uiFont`, with no motion.
- `destroy()` removes the card and is safe to call twice.
## Acceptance
- [ ] Tests check: the accessible name, one `<li>` per item, the tier words are visible, there are no `<button>`s, and `destroy()` can be called twice.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files
