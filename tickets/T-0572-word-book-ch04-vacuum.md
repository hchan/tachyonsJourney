---
id: T-0572
title: Word book words for ch04 (vacuum, speed of light, light-year)
kind: content
status: ready
chapter: ch04
parent: T-0466
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/glossary.ts, src/story/glossary.test.ts, docs/GLOSSARY.md]
---
## Goal
Add "Vacuum", "Speed of light" (about 300,000 km per second) and "Light-year" to the word book with chapter `[4]`, each tagged `established`. Check the list first so nothing is added twice.
## Acceptance
- [ ] A test checks that ch04 lists all three words.
- [ ] `science-fact-checker` and `dialogue-tone-editor` have been run.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files
