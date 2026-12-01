---
id: T-0463
title: Word book data and panel
kind: feature
status: ready
chapter: all
parent: T-0458
size: S
model: sonnet
priority: normal
depends: []
files: [src/story/glossary.ts, src/story/glossary.test.ts, src/game/ui/WordBookPanel.ts, src/game/ui/WordBookPanel.test.ts]
---

## Goal

About 35 science words in very simple language seeded from `docs/GLOSSARY.md`; each shows its chapter and a tag. Panel: filter box as a `<label>` plus `<input>`, list sorted A to Z, result count announced through an `aria-live` region. Split data and UI if it runs over.
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first
- [ ] every chapter word in `docs/GLOSSARY.md` appears in the data; Tachyon and cosmic string are tagged what-if
- [ ] `corepack pnpm gate` exits 0
- [ ] science-fact-checker and dialogue-tone-editor pass on the data
