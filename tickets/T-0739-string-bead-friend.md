---
id: T-0739
title: String game bead text names the friend when a memory exists
kind: feature
status: ready
chapter: ch12
priority: high
size: M
model: sonnet
depends: []
files: [src/game/minigames/string/beads.ts, src/game/minigames/string/beads.test.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
`MemoryBead.friend` is never shown. Add a pure `beadText(bead)` to `beads.ts` returning `"<friend>: <line>"`, or the title when there is no friend (format is a draft for owner). `StringGame.say()` uses it when a bead is reached.
## Acceptance
- [ ] beads test (fails first): a bead with a friend gives the friend-prefixed text; one without gives the title.
- [ ] StringGame test mocking `stringMemories` with one entry (fails first): the live region shows the friend-prefixed text.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Never edit `src/story/stringMemories.ts` (T-0701). No new story lines. Text stays DOM text.
