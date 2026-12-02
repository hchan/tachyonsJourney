---
id: T-0928
title: Recap card shows the chapter's cosmic calendar date
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0926]
files: [src/core/chapterRecap.ts, src/core/chapterRecap.test.ts, src/game/ui/ChapterRecapCard.ts, src/game/ui/ChapterRecapCard.test.ts]
---
## Goal
At the end of a chapter, "What did we learn?" adds "On the cosmic calendar, this was <date>.", reusing the lookup from `src/core/chapterOpening.ts` (T-0926). Ties the 12 chapters to the 12 months. New string draft for owner.
## Acceptance
- [ ] Fails first: `chapterRecap(<ch01>).calendar` is the ch01 event's date; a chapter with no event has `calendar: null` and no line.
- [ ] The card test renders the line as DOM text.
- [ ] `corepack pnpm gate` exits 0.
