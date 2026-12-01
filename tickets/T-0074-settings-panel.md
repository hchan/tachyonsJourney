---
id: T-0074
title: SettingsPanel: accessible DOM dialog for reduced motion, text size, music (mute) and high contrast
kind: feature
status: draft
chapter: none
parent: T-0070
size: S
model: sonnet
depends: [T-0071]
files: [src/game/ui/SettingsPanel.ts, src/game/ui/SettingsPanel.test.ts]
---
## Goal
One settings dialog, reused from the Title and from the pause menu. DOM only, no Phaser, no Director import: it takes values and reports patches.

`openSettingsPanel(doc, host: HTMLElement, opts: { settings: Settings; osPrefersReduced: boolean; onChange(patch: Partial<Settings>): void; onClose(): void }): { root: HTMLElement; close(): void; update(s: Settings): void }`

- `role="dialog"`, `aria-modal="true"`, `aria-labelledby` a visible `<h2>Settings</h2>`.
- Controls, each a native input with a visible `<label>` (no colour-only state, words say "On"/"Off"):
  - "Less motion" checkbox. When `osPrefersReduced` is true, show the line "Your device already asks for less motion." and keep the box checked and disabled (OS can only add calm, see T-0071).
  - "Text size" radio group: Normal / Large / Huge.
  - "Music" checkbox (unchecked = muted).
  - "High contrast" checkbox.
  - "Done" button.
- Each change calls `onChange` with a one-field patch at once (no Save button to forget).
- Focus: first control on open; Tab and Shift+Tab stay inside the dialog; Escape or Done calls `close()`; `close()` removes the node, removes every listener it added, calls `onClose` once, and returns focus to the element that was focused before opening.
- Buttons and inputs at least 44x44 CSS px hit area; sizes in `rem` so T-0073 text scaling applies.

## Acceptance
- [ ] `SettingsPanel.test.ts` (DOM test env), failing before the change: each control emits the right patch; OS-reduced case shows the note and a disabled checked box; Escape closes and restores focus; `close()` twice calls `onClose` once; after close no listeners fire (dispatch a click on a detached input, `onChange` not called); `update()` reflects new values.
- [ ] Every input has an accessible name (query by label text).
- [ ] `corepack pnpm typecheck`, `lint`, `test` exit 0.

## Notes / DO NOT
- Text lives in this module as constants for now; if a strings/i18n file appears later, file a `T-new` to move them.
- Do not import `phaser`, `three` or the Director.
