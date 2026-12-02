---
id: T-0932
title: String game names each friend as Tachyon passes them
kind: feature
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/string/beads.ts, src/game/minigames/string/beads.test.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Check first whether beads are already labelled. The story spec calls the ch12 string run a history of the journey. When a friend bead is reached, announce "<Friend>, chapter N" once in the existing live region (names from `src/core/friends.ts`, chapter numbers from list order; read only). Keep the T-0751 note cue and the T-0912 tug opening unchanged. New strings draft for owner.
## Acceptance
- [ ] Fails first: `beadLabel(i)` returns the friend's name and chapter; each bead is announced exactly once per attempt and restarts after `resetAttempt`.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer.
