---
id: T-0548
title: Word-book words for ch05 to ch08
kind: content
status: ready
chapter: all
parent: T-0466
priority: normal
size: S
model: sonnet
depends: [T-0522]
files: [src/story/glossary.ts, src/story/glossary.test.ts, docs/GLOSSARY.md]
---
## Goal
Add 6 to 8 tagged words, such as orbit, habitable, cell, fossil, extinction and asteroid. Use only words that already appear in ch05 to ch08 text.
Also apply the science review of T-0522: Helium's definition becomes exactly "The second lightest atom. Most of it was made just after the Big Bang. Stars make more by fusing hydrogen." (tag stays `established`).

## Acceptance
- [ ] Fails first: a test checks that ch05 to ch08 have 3 or more words each.
- [ ] No banned words appear.
- [ ] `science-fact-checker` passes.
- [ ] `corepack pnpm gate` exits 0.
