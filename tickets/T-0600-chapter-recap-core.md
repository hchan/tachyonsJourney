---
id: T-0600
title: Pure "what did we learn" recap for a chapter
kind: feature
status: ready
chapter: all
parent: T-0466
priority: high
size: S
model: sonnet
depends: []
files: [src/core/chapterRecap.ts, src/core/chapterRecap.test.ts]
---
## Goal
Add `chapterRecap(chapter: Chapter): ChapterRecap | null` in `src/core`. Pure: it imports only `src/story/types`.
- It gives back a fixed heading, "What did we learn?", the chapter title, and up to 3 items `{ factId, title, tag }`.
- Items are the facts named in the chapter's `facts` steps, in step order, with no repeats. If no step names a fact, it falls back to `chapter.facts`.
- A placeholder chapter (ch10) or a chapter with no facts gives `null`.
## Acceptance
- [ ] Tests cover: step order, no repeats, the cap of 3, the fallback, `null` for a placeholder, and that every item keeps its tag. They use made-up chapters only; no chapter file is imported.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files
