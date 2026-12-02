---
id: T-0939
title: Glossary entries for eight words the story already uses
kind: content
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/glossary.ts, src/story/glossary.test.ts, docs/GLOSSARY.md]
---
## Goal
Add entries for gamma ray, photon, gravity, spectrum, fossil, mammal, black hole and relativity. Each gets plain wording for ages 9-13 (≤ 25 words, UK spelling), chapter numbers and a fact tag. All wording is a draft for the owner. First confirm each word appears in chapter text (grep) and check how termSpans matches plurals; drop any word that does not appear and say so.
## Acceptance
- [ ] Fails first: a test that each added word appears in chapter text and has an entry.
- [ ] `corepack pnpm gate` exits 0. Main session runs science-fact-checker and dialogue-tone-editor.
