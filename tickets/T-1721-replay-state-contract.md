---
id: T-1721
title: All-games contract - a replay starts with clean input
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1718]
files: [src/game/minigames/replayState.contract.test.ts, docs/TESTING.md]
---
## Goal
`allGames.contract.test.ts` (~117-134) only compares listener, node, timer and tween counts across a restart. Nothing checks game behaviour after a shutdown with input still held. ZoneBand (`steer`) and String (`pointerY`) may keep held input like Dodge did (fixed by T-1718).

## Acceptance
- [ ] New `replayState.contract.test.ts`: for every mini-game id, press each bound key (and a pointer-down where the game uses one), shut down without releasing, start again, and assert the game reacts as a fresh scene does (reuse the fresh-scene probe idea in `retryLive.contract.test.ts` ~122).
- [ ] If a game fails, do NOT fix it here: mark it in a small `KNOWN` list with a comment and file a followup per game in the report.
- [ ] `corepack pnpm test`, typecheck, lint, depcruise pass.

## Notes / DO NOT
- One new test file plus its line in `docs/TESTING.md` (`tools/ci/testing-doc.test.ts` requires it). Shared helpers in `src/game/minigames/testing/` are read-only for this ticket.
