---
id: T-0965
title: ch09 dark matter and dark energy percentages tagged best-idea
kind: content
chapter: ch09
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch05-ch09.test.ts]
---
## Goal
`ch09.fact.dark` (ch09-smartest-man.ts ~97-100) gives the Planck percentages as `established`, but they come from the Lambda-CDM model. Decision (main session, delegated): retag as `best-idea` and append a short model sentence. Draft for owner: "These numbers come from our best model of the universe, so they may change." Check `ratio-real` (~105) the same way: the accelerating expansion is established; keep its tag unless its wording states model percentages.
## Acceptance
- [ ] Test (fail first): ch09.fact.dark has tag best-idea and its text is ≤ 25 words per line, UK spelling.
- [ ] `corepack pnpm gate` exits 0. Main session runs science-fact-checker and dialogue-tone-editor.
