---
id: T-1770
title: Progress notes in the timing game
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1769, T-1777]
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---
## Goal
Each on-time tap that does not win plays a rising note, numbered by on-time taps so far. Emit `progressNoteId(i)` (T-1769) on `game.events` with `SOUND_CUE_EVENT`, as `StringGame` does.

## Acceptance
- Fails first: one on-time tap emits exactly one note; a late tap emits none.
- No note on the winning step (the win cue covers it), on a miss, or after the game has finished.
- Gate green, including build.
