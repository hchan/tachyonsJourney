---
id: T-1670
title: Opt-in Plain font setting replaces the Tangerine script font
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: M
model: sonnet
depends: []
files: [src/story/types.ts, src/core/contracts.ts, src/core/save.ts, src/core/settings.ts, src/core/settings.test.ts, src/core/save.test.ts, src/game/ui/applySettings.ts, src/game/ui/applySettings.test.ts, src/game/ui/fonts.ts, src/game/ui/fonts.test.ts, src/game/ui/SettingsPanel.ts, src/game/ui/SettingsPanel.test.ts, index.html, src/game/Director.test.ts, src/game/ui/panels.teardown.contract.test.ts, src/game/ui/panels.a11y.contract.test.ts, src/core/contracts.test.ts, docs/SAVE-FORMAT.md]
---
## Goal
Decision X4 (ACCESSIBILITY.md): speaker names, fact-card titles, chapter headings and set-piece captions use the Tangerine script font (src/game/ui/fonts.ts:17-19), which is hard for dyslexic and young readers. Add an opt-in `plainFont: boolean` setting, default false, so nothing changes unless the child turns it on.
- `Settings` in src/story/types.ts gains `readonly plainFont: boolean` (shared single-writer file; this is the only ticket on it). Default false in src/core/contracts.ts.
- src/core/save.ts and src/core/settings.ts read and merge it exactly like `highContrast` (save.ts:68, settings.ts:26). No save version bump; an old save without it loads as false.
- src/game/ui/applySettings.ts sets `data-plain-font` on the root element.
- src/game/ui/fonts.ts: the display (and body, if it uses a script face) font stacks read a CSS variable, e.g. `var(--tj-display-font, "Tangerine", Georgia, serif)`; index.html sets that variable to a plain sans stack (Verdana, Arial, sans-serif) under `[data-plain-font="true"]`. Every user is DOM text, so a live toggle works.
- src/game/ui/SettingsPanel.ts gets a labelled checkbox "Plain font (easier to read)", at least 44 px target, keyboard reachable, same pattern as high contrast.
If any other file (e.g. another test that snapshots the Settings shape or the settings panel controls) must change, STOP and report it.

## Acceptance
- Fails first: applying `{ ...DEFAULT_SETTINGS, plainFont: true }` sets `data-plain-font="true"`; a save without `plainFont` loads as false; the panel shows the checkbox and toggling it saves the setting.
- Default settings render exactly as before (fonts.test.ts still sees Tangerine first when the variable is unset).
- Whole-folder vitest on src/core, src/story and src/game, typecheck, lint pass. Headless only. code-reviewer afterwards.

## Landing note (2026-12-19)

The build changed one part of the design. `displayFontStack()` reads `html[data-plain-font="true"]` when it is called and returns a sans-serif stack. It does not use a CSS `var(--tj-display-font)`, because Phaser canvas text cannot resolve CSS variables. `index.html` was left unchanged. A toggle applies to text created afterwards, not to text already on screen; a live switch for DOM text is a possible follow-up.
