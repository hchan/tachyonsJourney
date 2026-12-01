---
id: T-0072
title: Director: update settings, pause/resume, exit to title, erase save, replay a finished chapter
kind: feature
status: review
chapter: none
parent: T-0070
size: M
model: sonnet
depends: [T-0071, T-0021]
files: [src/game/Director.ts, src/game/Director.test.ts, src/core/chapterSelect.ts, src/core/chapterSelect.test.ts]
---
## Goal
The Director is the only code that starts or stops chapter scenes, so every shell action that changes the flow goes through it. Add:

1. **Load on construction.** Today `save` starts as `newSave()` until `begin()`. Load from storage in the constructor so a settings change made on the Title before `begin()` cannot overwrite progress.
2. **Settings.** `updateSettings(patch: Partial<Settings>): void` uses `updateSettings` from `core/settings`, writes the save, and notifies listeners added with `onSettingsChange(fn: (s: Settings) => void): () => void` (returns an unsubscribe). It does not restart the running scene.
3. **Pause.** `SceneRunner` gains optional `pause?(key)` and `resume?(key)`. `pause()` / `resume()` call them for the running scene; `paused` getter. Both are no-ops when nothing runs or already in that state.
4. **Exit to title.** `exitToTitle()`: bump the token (so a late `onDone`/`onFinish` is ignored), stop the running scene, clear `paused`, `runner.start(SceneKey.Title)`. Progress is what was last written (the start of the current step), so `begin()` resumes there.
5. **Erase.** `eraseSave(): boolean`: `clearSave`, then the in-memory save becomes `newSave(currentSettings)` and is written, so settings survive and `hasProgress` is false. Returns false (never throws) if storage is blocked.
6. **Chapter replay.** New pure `src/core/chapterSelect.ts`:
   - `chapterSelectUnlocked(save)`: true when `save.ending !== null` (the game has been finished once).
   - `chapterChoices(registry, save)`: one entry per registry chapter, `{ id, title, number, state }`, `number` from list order (1-based), `state` is `'play'` (unlocked, in `completedChapters`, has steps, status not `placeholder`), `'locked'` or `'coming-soon'` (placeholder or no steps).
   - Director `replayChapter(id): boolean`: false unless that choice is `'play'`. Plays that chapter's steps from 0 with the usual scenes; mini-games still use the normal contract. When the chapter's last step finishes, it calls `exitToTitle()`. Also `chapterChoices(): readonly ChapterChoice[]` on the Director (its registry + current save) so UI never needs the registry. During a replay the progress fields of the save (`chapterId`, `stepIndex`, `completedChapters`, `ending`) are never changed or written; settings changes still are.

## Acceptance
- [x] `Director.test.ts` (fake runner + Map storage), each failing before the change:
  - `updateSettings` before `begin()` keeps a stored mid-game position; listener called once with the new settings; unsubscribe stops it.
  - `pause`/`resume` call the runner with the running key; double pause calls once.
  - `exitToTitle` starts Title, stops the running scene, and a stale `onDone` from the old scene does not advance; `begin()` afterwards starts the same chapter and step.
  - `eraseSave` leaves storage with no progress (`hasProgress` false) and the old `textSize` kept; a throwing storage returns false and does not throw.
  - `replayChapter` on a locked chapter returns false and starts nothing; on a finished game it walks the chapter's steps then starts Title, and the stored save is byte-identical apart from settings.
- [x] `director.chapterChoices()` equals `chapterChoices(CHAPTERS, director.state)`.
- [x] `chapterSelect.test.ts`: lock before ending, unlock after; ch10 placeholder is `'coming-soon'`; numbers follow list order.
- [x] Existing `Director.test.ts` and `src/game/walkthrough.test.ts` still pass unchanged.
- [x] `corepack pnpm typecheck`, `lint`, `depcruise`, `test` exit 0.

## Notes / DO NOT
- `Director.ts` is a shared file: only this ticket in the epic touches it. `main.ts` wiring of `pause`/`resume` is T-0078.
- `chapterSelect.ts` stays pure (core rules, `.claude/rules/core-purity.md`).
- No game over: replay must never write a worse state than before.
