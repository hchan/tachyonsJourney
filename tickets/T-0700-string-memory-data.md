---
id: T-0700
title: String game beads show a per-chapter memory line, with the chapter title as fallback
kind: feature
status: ready
chapter: ch12
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/story/stringMemories.ts, src/game/minigames/string/beads.ts, src/game/minigames/string/beads.test.ts]
---
## Goal
The README says the ch12 game shows "a summary of all his friends that he met in the past". Today `memoryBeads()` only shows chapter titles. Add a pure module `src/story/stringMemories.ts` that exports `STRING_MEMORIES: Partial<Record<ChapterId, { friend: string; line: string }>>`, starting as an empty object. `memoryBeads()` uses the memory text when a chapter has one and the chapter title when it does not.
## Acceptance
- [ ] beads.test.ts: with an injected map, a bead uses its memory text. Without one, it falls back to the title. Placeholder chapters and ch12 are still skipped.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Write no story text: the map ships empty and T-0701 fills it. Do not touch src/story/types.ts. Run three-disposal-reviewer (this is a mini-game change).
