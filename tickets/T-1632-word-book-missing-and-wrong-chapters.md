---
id: T-1632
title: Fix the Word book terms and chapter numbers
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
1. Add "entanglement" (ch01 fact), "cosmic web" (ch09, `ch09.fact.web`) and "gravitational wave" (ch12) to `glossary.ts` and `docs/GLOSSARY.md`, each with its chapter and tag.
2. Fix chapter numbers that point to chapters that never use the word: "Redshift" lists ch9 but only ch10 uses it; "Light-year" is taught in ch10 but lists only ch4 (T-0572 set [4] on purpose, so add 10, do not replace 4).
3. "Absolute zero" (listed ch12) and "Observable universe" (listed ch11) appear nowhere in story text or mini-games. Draft for owner: drop both from the Word book (docs describe only what exists).

## Acceptance
- Fails first: a new test checks the three new terms and their chapters, and greps each listed chapter's story data for its term (allow-list for mini-game-only words such as Nanometre).
- The existing "includes every science term of docs/GLOSSARY.md" test passes. science-fact-checker runs. Gate green.
