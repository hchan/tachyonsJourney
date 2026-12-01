---
id: T-0062
title: Add an optional spoken-text field to StoryLine for read-aloud
kind: code
status: done
chapter: all
parent: T-0061
size: S
model: sonnet
depends: [T-0061]
files: [src/story/types.ts, src/story/chapters/ch09-smartest-man.ts]
---
## Goal
`StoryLine` has no way to give screen readers or read-aloud a different text from the display text. ch09.einstein.3 shows "E = mc²", which should be read as "energy equals mass times the speed of light squared". Add an optional `spoken` field and use it there.

## Acceptance
- [ ] `StoryLine.spoken?: string`, with a test.
- [ ] ch09.einstein.3 sets it.

## Audit note (2026-12-01)
`src/story/types.ts` has `spoken?: string`, used in `src/story/chapters/ch09-smartest-man.ts`; landed with T-0061.
