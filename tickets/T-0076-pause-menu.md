---
id: T-0076
title: PauseMenu and ConfirmDialog: a Menu button in every scene with Resume, Settings and Exit to title
kind: feature
status: review
chapter: none
parent: T-0070
size: M
model: sonnet
depends: [T-0072, T-0074]
files: [src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts, src/game/ui/ConfirmDialog.ts, src/game/ui/ConfirmDialog.test.ts]
---
## Goal
A child must always be able to stop and leave. One DOM control, mounted once for the whole game (T-0078 mounts it), so no scene needs its own.

1. `ConfirmDialog.ts`: `openConfirm(doc, host, { title, body, yesLabel, noLabel, onYes, onNo }): { root; close() }`. `role="alertdialog"`, focus starts on the **No** button (the safe choice), Escape = No, focus trap, focus return, listeners removed on close. Reused by T-0077 for erase and new game.
2. `PauseMenu.ts`: `mountPauseMenu(doc, host, opts: { onPause(): void; onResume(): void; onOpenSettings(): void; onExitToTitle(): void }): { setVisible(v: boolean): void; isOpen(): boolean; destroy(): void }`.
   - A fixed "Menu" button, top-right, at least 44x44 CSS px, `aria-haspopup="dialog"`, label text "Menu" (not icon only).
   - Opening (button, or Escape / P key when no other dialog is open) calls `onPause` and shows a dialog: "Paused" heading, buttons Resume, Settings, Exit to title.
   - Resume (or Escape inside the menu) closes and calls `onResume`.
   - Settings calls `onOpenSettings` (the caller opens T-0074's panel over the menu).
   - Exit to title opens ConfirmDialog: "Go back to the title?" / "Your place is saved. You can carry on later." Yes calls `onExitToTitle` and closes without `onResume`; No returns to the menu.
   - `setVisible(false)` hides the Menu button (used on the Title, which has its own buttons) and closes an open menu with `onResume`.
   - `destroy()` removes all nodes and every `keydown`/`click` listener it added.

## Acceptance
- [ ] `ConfirmDialog.test.ts`, failing before the change: focus starts on No; Escape calls `onNo` once; Yes calls `onYes` once; no listener after close.
- [ ] `PauseMenu.test.ts`, failing before the change: click Menu -> `onPause` once and dialog shown; Escape -> `onResume` once; P opens; key handler ignores keys while focus is in a text input; Exit -> confirm -> Yes calls `onExitToTitle` and not `onResume`; No keeps the menu open; `setVisible(false)` hides the button; after `destroy()` Escape does nothing and the host has no child nodes.
- [ ] Menu button and dialog buttons have accessible names; no state shown by colour only.
- [ ] `corepack pnpm typecheck`, `lint`, `test` exit 0.

## Notes / DO NOT
- No Phaser and no Director import: callbacks only. Pausing the Phaser scene is the Director's job (T-0072), wired in T-0078.
- Do not handle keys with Phaser input; DOM `keydown` on the document, removed on destroy.
