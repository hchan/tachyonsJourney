---
id: T-1510
title: mark chapter 10 approved (owner approved the draft as is)
kind: content
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch10-the-runaway-galaxies.ts, src/story/chapters/ch10-the-runaway-galaxies.test.ts, CLAUDE.md, docs/story/CHAPTERS.md]
---
## Goal
The owner approved the chapter 10 text as is on 2026-12-17. Do not change any story text.
- ch10 data: `status: 'draft'` becomes `'approved'`; the header comment says approved by the owner 2026-12-17 (drop "Draft, awaiting owner review").
- ch10 test: the name and the assertion expect `'approved'`.
- CLAUDE.md: the two mentions (line 7 "chapter 10 is a draft, T-0812" and the Chapter registry line "Chapter 10 is a draft ... until the owner approves its story") now say chapter 10 was approved by the owner (2026-12-17). Edit only those sentences.
- docs/story/CHAPTERS.md: the scope line, the ch10 table row and the line-63 note say approved, not draft awaiting review.
- Leave README.md alone (the owner's story spec). Report it as a follow-up for the owner.
Run `git grep -n "awaiting owner" -- src docs CLAUDE.md` and report any remaining hit outside the files above.
