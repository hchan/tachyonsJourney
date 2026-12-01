---
id: T-0461
title: Discoveries data ("How do we know?")
kind: content
status: ready
chapter: all
parent: T-0458
size: S
model: sonnet
priority: normal
depends: []
files: [src/story/discoveries.ts, src/story/discoveries.test.ts]
---

## Goal

About 12 entries `{id, year, who, clue, learned, tag, factIds[], chapterIds[]}`: Payne, Bethe, Herschel, Leavitt, Lemaitre and Hubble, Einstein, Zwicky and Rubin, Penzias and Wilson, Perlmutter, Schmidt and Riess, LIGO 2015. Must match `docs/SCIENCE-NOTES.md` row SN-006. Do not link to chapter 10 facts (it has none until T-0040). science-fact-checker reviews these, especially the Lemaitre/Hubble credit and Einstein's "blunder".
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first
- [ ] every `factId` resolves in `CHAPTERS` (read-only import); every entry has a tag; ids are unique
- [ ] `corepack pnpm gate` exits 0
- [ ] science-fact-checker and dialogue-tone-editor pass
