---
id: T-1772
title: Progress notes in the dodge game
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1769]
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts]
---
## Goal
Passing 25%, 50% and 75% progress each plays one rising note (three at most per attempt). Keep the counting separate from the 10% text steps. Emit `progressNoteId(i)` (T-1769) on `game.events` with `SOUND_CUE_EVENT`, as `StringGame` does.

## Acceptance
- Fails first: passing 25% emits one note, and further frames emit none. A retry starts again from the first note.
- No note on the winning step (the win cue covers it), on a miss, or after the game has finished.
- Gate green, including build.
