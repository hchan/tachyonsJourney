---
id: T-0577
title: docs/story/CHAPTERS.md - quote the current howToPlay text
kind: docs
status: ready
chapter: all
size: S
model: sonnet
priority: low
depends: [T-0560, T-0561]
files: [docs/story/CHAPTERS.md]
---

## Goal

T-0560 and T-0561 changed the howToPlay text in several chapters (they now name the keys and touch controls). `docs/story/CHAPTERS.md` still quotes the old ch04, ch05 and ch12 strings, and maybe others. Update every quoted howToPlay string so it matches `src/story/chapters/ch*.ts` exactly. Docs describe only what exists.

Do NOT run Prettier outside this file.

## Acceptance

- [ ] Every howToPlay quoted in CHAPTERS.md matches the chapter file (grep-check each one).
- [ ] `corepack pnpm gate` exits 0.
