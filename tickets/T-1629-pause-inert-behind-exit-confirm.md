---
id: T-1629
title: Make the Pause menu inert behind the Exit confirm
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts]
---
## Goal
Feedback sets `inert` and `aria-hidden` on the Pause dialog (via `askFeedback` and `applyInert`), but `askExit` does not, so two `aria-modal` dialogs are live and a screen reader can reach Resume and Settings behind the Yes/No.

In `askExit`, set `inert = true` and call `applyInert()`; clear it in `onNo` and return focus to Exit. `onYes` already closes the menu. The existing test "Escape with body focus only cancels the Exit confirm" must stay green. No player-facing string changes.

## Acceptance
- Fails first: after clicking Exit the Pause dialog has `inert` and `aria-hidden="true"`; after No both are gone and focus is on Exit.
- Gate green. code-reviewer runs before landing.
