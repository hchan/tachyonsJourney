---
id: T-1651
title: One shared another-modal-is-open check in src/game/ui
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: M
model: sonnet
depends: []
files: [src/game/ui/modalOpen.ts, src/game/ui/modalOpen.test.ts, src/game/ui/DialogueBox.ts, src/game/ui/ChapterOpeningCard.ts, src/game/scenes/ResultScene.ts, src/game/scenes/EndingScene.ts, docs/UI-HELPERS.md]
---
## Goal
The selector `[aria-modal="true"]` is written in four places (DialogueBox ~lines 29/187/280, ChapterOpeningCard line 14 OTHER_MODAL, ResultScene ~191, EndingScene ~251). Add `src/game/ui/modalOpen.ts`:
`export const MODAL_SELECTOR = '[aria-modal="true"]';` and `export function otherModalOpen(doc: { querySelector?(s: string): Element | null }, except?: string): boolean` (with `except` it queries `${MODAL_SELECTOR}:not(${except})`; a doc without querySelector returns false). Use it in the four callers, keeping behaviour identical (ChapterOpeningCard passes `'.chapter-opening'`). Outside modalOpen.ts no file may contain the text `aria-modal="true"` (setAttribute('aria-modal','true') is fine). Add a row and a short `## modalOpen.ts` section to docs/UI-HELPERS.md; its Users line names only classes that exist (`DialogueBox`, `ChapterOpeningCard`, `ResultScene`, `EndingScene`) and any backticked path must resolve (src/game/uiHelpersDoc.test.ts).

## Acceptance
- New unit tests: no modal, a modal open, a modal excluded by `except`, a doc with no querySelector, `aria-modal="false"`. Existing DialogueBox, ChapterOpeningCard, ResultScene and EndingScene tests pass unchanged.
- Run whole-folder vitest `src/game` (it includes the doc test), typecheck and lint. Run code-reviewer afterwards (main session).
