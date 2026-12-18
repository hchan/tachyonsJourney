---
id: T-1518
title: Credits panel: tests that focus returns to the opener on every close path
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/CreditsPanel.test.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
Closing Credits with the Close button is tested (CreditsPanel.test.ts:170) but no test checks that focus returns to the opener, and none covers the title screen's delayed loader (`openCreditsLazy`, TitleScene.ts:383).
- CreditsPanel.test.ts: after a Close-button click, focus is on the opener.
- TitleScene.test.ts: click Credits, flush the lazy import, close; focus is back on the Credits button.
Test-only, no source change. Acceptance: removing the `previous.focus?.()` line in CreditsPanel.ts (~l.84) makes both new tests fail. Prove it by mutating a copy under ~/.scratch (never edit the source and commit it), and report it.
