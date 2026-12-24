---
id: T-1769
title: Shared progress notes for the quiet games
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1768]
files: [src/core/audio/progressNotes.ts, src/core/audio/progressNotes.test.ts, src/game/audio/cueRouter.ts, src/game/audio/cueRouter.test.ts, docs/AUDIO.md]
---
## Goal
Timing, Dodge and Platformer make no sound for a good move; only win, fail and skip are heard. Add the shared note; T-1770 to T-1772 use it.

- New pure `src/core/audio/progressNotes.ts`, shaped like `stringNotes.ts`: `progressNoteId(i)`, `isProgressNoteId(id)` and `progressNoteCue(i)`. A short, soft, rising note, clamped at the top, with `reducedLayers`. Caption: "Soft rising note". Quieter than the `success` cue.
- `cueRouter` plays `progress-note-<i>`.
- Document it in `docs/AUDIO.md`; say no game uses it yet `(planned)`.

## Acceptance
- Fails first: the router ignores `progress-note-0`.
- Notes rise with i, stay under `HARMONIC_CEILING_HZ`, and bad indices are clamped.
- Gate green.
