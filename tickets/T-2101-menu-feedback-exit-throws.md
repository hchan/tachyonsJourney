---
id: T-2101
title: The Menu stays usable when Feedback or the exit question fails to open
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-2099]
files: [src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts, src/game/ui/FeedbackPanel.ts, src/game/ui/FeedbackPanel.test.ts, src/game/ui/ConfirmDialog.ts, src/game/ui/ConfirmDialog.test.ts, src/game/shell.test.ts]
---

## Goal

`askFeedback` and `askExit` in `src/game/ui/PauseMenu.ts` make the Menu inert and then open a panel. If opening throws,
nothing undoes that, so the Menu stays inert. T-2099 fixed the same gap for Settings and the Fact Book.

## Acceptance

- [ ] Failing-first tests for both: when opening throws, the Menu is no longer inert, focus is back on the button that was
      pressed, the error reaches the console, and pressing the button again tries again.
- [ ] A panel that throws while opening removes its own overlay and listeners, then throws the error on, as in
      `src/game/ui/SettingsPanel.ts`.
- [ ] Opening and closing normally behave as before.
- [ ] In `src/game/shell.test.ts`, the T-2099 failure tests also check that Escape and Tab work in the Menu afterwards,
      and that focus moves only once the Menu is no longer inert.

## Notes / DO NOT

- Tests only in `shell.test.ts`; do not change `shell.ts`.
- No new player-facing text.
