---
id: T-1704
title: Replaying chapter 12 and carrying on reaches the Phase Transition ending
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/Director.ts, src/game/Director.test.ts, docs/CHAPTER-FLOW.md]
---
## Goal
Replaying chapter 12 from the Chapters list and choosing "It changes into something new" plays through to the end and then lands on the Title. A normal run shows the Phase Transition ending there. Cause: `showReplay` (`Director.ts` near line 362) always calls `exitToTitle()` when the steps run out; only an ending picked inside the choice goes through `replayEnding`.

Fix: when the step is undefined and the replayed chapter is the last chapter with steps in the registry, call `this.replayEnding(DEFAULT_ENDING)` (or the ending `next()` in `src/core/progression.ts` would give); otherwise `exitToTitle()`. Progress is still not advanced. Update `docs/CHAPTER-FLOW.md` line 38.

## Acceptance
- [ ] Fails first: save with every chapter done and `endingsFound: ['no-end']`; `replayChapter(CH12)`, pick carry-on, finish each step (mini-game `onFinish` with `won`). Expect the last scene `Ending` with `phase-transition`, and `endingsFound` to include it.
- [ ] Replaying any other chapter still returns to the Title.
- [ ] `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- Director.ts is a shared file; nothing else edits it in this batch.
