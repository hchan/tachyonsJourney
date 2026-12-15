---
id: T-1160
title: Safe-area padding on the shared UI root for notched phones
kind: bug
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1158]
files: [src/game/ui/stageFrame.ts, src/game/ui/stageFrame.test.ts]
---
## Goal
Found by code-reviewer after T-1155 added viewport-fit=cover. Only DialogueBox, PauseMenu, SoundCaption, MiniGameScene and #rotate-hint use env(safe-area-inset-*); ChapterOpeningCard, FactCardView, WinMoment, ChapterRecapCard and the *Panel overlays do not, so on a notched phone in landscape their edges and buttons can sit under the notch. Locate the shared container that DOM overlays append to (stageFrame.ts / uiRoot; builder: confirm file names, you may swap in the right ones) and add safe-area padding once there, without double-padding the panels that already pad. Add a test. Acceptance: red before. Not index.html.
