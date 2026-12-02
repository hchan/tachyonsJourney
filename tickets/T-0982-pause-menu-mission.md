---
id: T-0982
title: Pause menu shows the current mission
kind: feature
chapter: none
parent: none
status: ready
priority: normal
size: M
model: sonnet
depends: []
files: [src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts, src/game/shell.ts, src/game/shell.test.ts]
---
## Goal
New PauseMenu option `getMission?: () => string | null`. When it returns a string, the dialog shows "Your mission: …" as DOM text (draft for owner).
## Acceptance
- [ ] Test (fails first): with a mission it shows; with null nothing is shown.
- [ ] Wire it in `shell.ts` only if the shell already knows the current mini-game's mission. Otherwise file `tickets/T-new-pause-mission-wiring.md` and leave Director.ts alone.
- [ ] `corepack pnpm gate` exits 0.
