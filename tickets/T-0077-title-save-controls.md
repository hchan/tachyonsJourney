---
id: T-0077
title: Title: Settings, Erase save, Chapters, and a confirm before New game replaces progress
kind: feature
status: review
chapter: none
parent: T-0070
size: S
model: sonnet
depends: [T-0072, T-0074, T-0075, T-0076]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
The Title already shows Continue (when `hasProgress`) and New game. Make it the full save and settings hub. Read `node_modules/phaser/skills/scenes/SKILL.md` first.

- Buttons, in this order: Continue (if progress), New game, Chapters (only when `chapterSelectUnlocked(director.state)`), Settings, Erase save (only if progress).
- **New game** with progress opens ConfirmDialog (T-0076): "Start a new journey?" / "Your saved place will be replaced." Yes -> `director.newGame()`. Without progress it starts at once, as now.
- **Erase save** opens ConfirmDialog: "Erase your saved journey?" / "Your settings stay. This cannot be undone." Yes -> `director.eraseSave()`, then rebuild the button list (Continue, Chapters and Erase disappear) and focus New game. If `eraseSave()` returns false, show the DOM line "Could not erase. Your browser blocked it." (role `status`).
- **Settings** opens SettingsPanel (T-0074) with `director.state.settings`; `onChange` -> `director.updateSettings(patch)`.
- **Chapters** opens ChapterSelectPanel (T-0075) with `director.chapterChoices()`; pick -> `director.replayChapter(id)`.
- Read the save through the Director (`director.state`) instead of `loadSave(window.localStorage)` when a Director is present; keep `canContinue(storage)` as the fallback when it is not (tests, dev shortcut).
- Teardown: on `shutdown` close any open panel or dialog and remove every listener (extend the existing `teardown`).

## Acceptance
- [ ] `TitleScene.test.ts` (testing `buildTitleDom` and handlers, as the file does now), failing before the change: button order per save state (fresh / mid-game / finished); New game with progress does not call `newGame` until Yes; Erase -> Yes calls `eraseSave` and removes Continue; erase failure shows the status line; Settings change calls `updateSettings` with the patch; Chapters hidden before an ending and shown after.
- [ ] Teardown test: after shutdown no dialog node remains in the host.
- [ ] `corepack pnpm typecheck`, `lint`, `test` exit 0.

## Notes / DO NOT
- Do not edit `Director.ts`, `main.ts` or the panels; if an API is missing, file a `T-new`.
- Keep the pulse and backdrop behaviour unchanged.
