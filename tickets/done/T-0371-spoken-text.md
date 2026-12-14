---
id: T-0371
title: "Story lines can carry spoken text for screen readers (supersedes T-0062)"
kind: code
status: done
chapter: ch09
size: S
model: sonnet
depends: []
files: [src/story/types.ts, src/story/chapters/ch09-smartest-man.ts, src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts, tickets/done/T-0371-spoken-text.md]
---
## Goal
Screen readers read "E = mc²" as symbols. Add an optional `spoken?: string` to `StoryLine` (src/story/types.ts ~58-62). DialogueBox shows `text` on screen and puts `spoken ?? text` in its live region. Give the ch09 Einstein line with the formula a spoken form, for example "E equals m c squared". Read the draft T-0062 for context; a leftover branch `t-0062-c` exists, but don't merge it.

## Acceptance
- [ ] A test (fail first) shows the live region gets the spoken words and the visible text is unchanged; lines without `spoken` are unchanged.
- [ ] `corepack pnpm gate` passes.
