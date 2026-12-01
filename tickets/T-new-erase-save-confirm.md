---
id: T-new
title: Erase-progress control that asks first and keeps settings
kind: feature
status: draft
chapter: all
parent: T-0070
size: S
model: sonnet
depends: [T-0072, T-0079]
files: [src/game/ui/EraseConfirm.ts, src/game/ui/EraseConfirm.test.ts]
---
## Goal
Found by T-0079: `Director.eraseSave()` has no caller, so there is no UI to erase and no "are you sure" step. Add a DOM confirm dialog (default focus on Cancel, kind wording) wired from the Title or Settings. A blocked storage shows a friendly note, not an error. Update `docs/NO-GAME-OVER.md`.
