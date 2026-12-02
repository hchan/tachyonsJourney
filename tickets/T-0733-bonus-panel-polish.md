---
id: T-0733
title: BonusGamesPanel - locked-row wording, aria-label, no empty list
kind: fix
status: ready
chapter: none
parent: T-0448
priority: normal
size: XS
model: sonnet
depends: [T-0674]
files: [src/game/ui/BonusGamesPanel.ts, src/game/ui/BonusGamesPanel.test.ts]
---
## Goal
Review findings on T-0674 (d4dba7d):
1. The locked label repeats the chapter number after the row suffix, and its lowercase "chapter" doesn't match the UI's "Chapter". Change `Finish chapter ${n} to unlock` to `Unlocks when you finish Chapter ${n}` (dialogue-tone-editor, draft for owner).
2. Change the Play button aria-label from `Play: <mission>` to `Play <mission>`.
3. With no entries, don't append an empty `<ul>` after "No bonus games yet.".
## Acceptance
- [ ] Tests (fail first) for the new label, the aria-label, and no `<ul>` when empty.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
No other string changes. No Prettier outside these files.
