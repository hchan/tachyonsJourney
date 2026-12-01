---
id: T-0070
title: Player shell around the game (settings, save controls, pause, chapter select, no game over)
kind: epic
status: done
chapter: all
parent: none
size: S
model: opus
depends: []
files: []
---
## Goal
The game has chapters, a Director and a Title with Continue/New game, but no shell a child can steer by: no settings, no way to erase a save, no way out of a scene once it starts, no replay of a finished chapter, and nothing that proves "nobody can lose for good" across the whole flow. This epic groups the children that add that shell.

Children, in build order (each lists its own `depends`):

1. T-0071 core settings model (`highContrast`, `updateSettings`, text scale, reduced-motion resolve)
2. T-0072 Director: settings, pause/resume, exit to title, erase save, chapter replay
3. T-0073 apply settings to the page (text size, high contrast CSS, contrast check)
4. T-0074 SettingsPanel DOM dialog
5. T-0075 ChapterSelectPanel DOM dialog
6. T-0076 PauseMenu and ConfirmDialog DOM controls
7. T-0077 Title: Settings, Erase save, Chapter select, confirm before New game overwrites
8. T-0078 wire the shell in `main.ts` + docs
9. T-0079 no-game-over audit test + doc

Parallel lanes once T-0071 is merged: {T-0072}, {T-0073}, {T-0074}. After T-0072: {T-0075}, {T-0076}. Files lists are disjoint, so no two children share a file.

## Acceptance
- [ ] Every child is `done` or `dropped`.
- [ ] `corepack pnpm gate` green on master after the last merge.

## Notes / DO NOT
- Readable text is DOM, not canvas (CLAUDE.md). All panels here are DOM.
- Mute means `Settings.musicOn = false`. Audio playback itself is T-0042 (blocked on ffmpeg); this epic only stores and exposes the flag.
- No analytics, no network, no accounts.

## Audit note (2026-12-01)
Epic with no open children.
