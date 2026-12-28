---
id: T-2077
title: Mini-game controls beside an open dialog cannot be used
kind: bug
status: dropped
chapter: all
parent: none
priority: high
size: M
model: sonnet
depends: [T-2073]
files: [index.html, src/game/ui/modalOpen.ts, src/game/ui/modalOpen.test.ts, src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts, src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, docs/ACCESSIBILITY.md]
---

## Goal

A dialog opened from the Menu button covers only part of the page. Nothing blocks what is beside it, so a click there still
works. Found by reading, in the review of T-2073; confirm it in a browser first:

- "Try again", "Close" and "Skip for now" (`attemptPanel.ts`) can be pressed beside the open Menu. Focus leaves the
  dialog, and the Menu ignores Escape and Tab while focus is outside it. Skip finishes the game, and the story moves on
  behind the Menu.
- On-screen game controls (for example in `ZoneBandGame.ts`) also act, and a miss then takes the focus.

Prefer one central fix over a guard per game. One idea to test: an invisible full-page shield inside `#game` while a
modal dialog is open, above the game and below the dialogs (z-index 20). A click on it must not move the focus either.

## Acceptance

- [ ] Real mouse clicks beside the open Menu, Settings and Fact book change nothing in the game, and the focus stays in
  the dialog. Tried with the "Try again" panel open and with on-screen game controls. Before and after logs.
- [ ] Every button in the Menu, in Settings opened over it, in the Exit question and on the chapter opening card still works.
- [ ] After the dialog closes, the first click on a game control works.
- [ ] A test that fails first. Nothing is left on the page after the dialog closes or the scene restarts.
- [ ] `docs/ACCESSIBILITY.md` says what happens to clicks beside a dialog.

## Notes / DO NOT

- Keep T-2073's guards on Hint and Keep going unless they are proven redundant.
- No `mouse*` or `touch*` listeners (`pointerOnly.contract.test.ts`). In headless Chrome, cancelling `pointerdown` on
  Hint kept the focus in the Menu; `tickets/done/T-1786*` says otherwise for the platformer's arrows, so test it.
- The chapter opening card is also `aria-modal`. Do not cover its own controls.
- Do not change how the dialogs look, and add no dimming.

## Dropped

Built in `6a3bee3c`, merged in `6da6603b` and reverted in `d84a5ab8`: two tests in `FossilLayersGame.test.ts` failed with
`host.removeEventListener is not a function` on a fake element. T-2084 brings the work back.
