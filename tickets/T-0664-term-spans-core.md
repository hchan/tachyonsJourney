---
id: T-0664
title: Pure finder for Word book terms inside a line of text
kind: feature
status: ready
chapter: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/termSpans.ts, src/core/termSpans.test.ts]
---
## Goal
`termSpans(text, terms)` returns `{start, end, term}[]`. Matches are whole-word and case-insensitive. The longest match wins. Each term is marked only the first time it appears, and spans never overlap. It takes plain strings, with no import from src/story.
## Acceptance
- [ ] Tests fail first, covering plurals not matching mid-word, multi-word terms, overlaps and an empty list.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do NOT run Prettier outside these files.
