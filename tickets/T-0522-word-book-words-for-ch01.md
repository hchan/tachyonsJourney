---
id: T-0522
title: Word book words for ch01-ch04
kind: content
status: ready
chapter: all
size: S
model: sonnet
priority: normal
parent: T-0466
depends: [T-0529]
files: [src/story/glossary.ts, src/story/glossary.test.ts]
---
## Goal
Each of ch01 to ch04 should have at least 3 word book words. Candidates: hydrogen, helium, atom (ch02); core, energy (ch03); visible spectrum (ch04). Plain words, tagged, no repeats.
## Acceptance
- [ ] A test fails without the change: chapters 1 to 4 each have 3 or more entries, and no term appears twice.
- [ ] `science-fact-checker` passes.
