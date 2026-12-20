---
id: T-1621
title: Keep progress from another open tab when saving
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: M
model: sonnet
depends: []
files: [src/core/save.ts, src/core/save.test.ts, src/game/Director.ts, src/game/Director.test.ts, docs/SAVE-FORMAT.md]
---
## Goal
The Director reads the save once (`Director.ts` ~line 129) and later writes its own copy over storage (`save.ts` ~191-198). With two tabs open, a write from the older tab wipes chapters and endings the newer tab finished.

Add a pure `mergeProgress(onDisk, mine)` to `src/core/save.ts`:
- `completedChapters` and `endingsFound` are the union (keep a stable order: registry or first-seen order, as the save already does).
- Position (`chapterId`, `stepIndex`): the further one wins (later chapter in registry order, then higher step). Owner rule 2026-12-19 "go Recommended": furthest position wins.
- Settings stay `mine` (the tab the player is using).

Call it before writing in the Director's progress writes (`advance`, `chooseEnding`, `replayEnding`, and any other progress save), by loading the stored save and merging. `newGame` and `eraseSave` must NOT merge: they reset on purpose. A missing or unreadable stored save merges as `mine`.

Document the rule in `docs/SAVE-FORMAT.md` in two or three lines.

## Acceptance
- Fails first: a Director test writes a stored save with ch01 and ch02 completed, builds a Director whose in-memory save has only ch01, finishes a step, and expects storage to still list ch02 and keep the further position.
- Unit tests for `mergeProgress`: unions, furthest position, settings from `mine`, idempotent (`merge(a,a)` equals `a`).
- `newGame` and `eraseSave` still reset (existing tests pass; add one that a stored further save is not merged back after `newGame`).
- Gate green. code-reviewer runs before landing.
