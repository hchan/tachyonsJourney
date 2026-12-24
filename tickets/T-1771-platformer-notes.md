---
id: T-1771
title: Progress notes in the platformer
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1769, T-1776]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
Landing on a new best ledge plays a rising note, numbered by ledge. Emit `progressNoteId(i)` (T-1769) on `game.events` with `SOUND_CUE_EVENT`, as `StringGame` does.

## Acceptance
- Fails first: a new best ledge emits one note; landing on an old ledge again emits none, and standing still emits none per frame.
- No note on the winning step (the win cue covers it), on a miss, or after the game has finished.
- Gate green, including build.
