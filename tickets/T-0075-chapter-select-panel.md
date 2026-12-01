---
id: T-0075
title: ChapterSelectPanel: DOM list of finished chapters to replay
kind: feature
status: review
chapter: all
parent: T-0070
size: S
model: sonnet
depends: [T-0072]
files: [src/game/ui/ChapterSelectPanel.ts, src/game/ui/ChapterSelectPanel.test.ts]
---
## Goal
After the game has been finished once, the Title offers "Chapters". This panel lists them from `chapterChoices(registry, save)` (T-0072) and reports a pick. DOM only; no Director import.

`openChapterSelect(doc, host, opts: { choices: readonly ChapterChoice[]; onPick(id: ChapterId): void; onClose(): void }): { root: HTMLElement; close(): void }`

- `role="dialog"`, `aria-modal="true"`, heading "Chapters". An ordered list; each row a `<button>` reading "Chapter {number}: {title}".
- `'play'` rows are enabled. `'locked'` rows are disabled and add the words "Not yet"; `'coming-soon'` rows are disabled and add "Coming soon". State is never shown by colour alone.
- Picking calls `onPick(id)` then `close()`. "Back" button and Escape close. Focus trap and focus return as in T-0074; all listeners removed on close.
- Long lists scroll inside the dialog; sizes in `rem`.

## Acceptance
- [ ] `ChapterSelectPanel.test.ts` (DOM env), failing before the change: renders one button per choice in order with the right label; disabled rows carry "Not yet" / "Coming soon" text; clicking a `'play'` row calls `onPick` once with its id and closes; a disabled row does nothing; Escape closes and restores focus; no listener fires after close.
- [ ] Built from the real `CHAPTERS` with a finished save: chapter 10 row says "Coming soon".
- [ ] `corepack pnpm typecheck`, `lint`, `test` exit 0.

## Notes / DO NOT
- Titles come from story data, never typed into this module.
