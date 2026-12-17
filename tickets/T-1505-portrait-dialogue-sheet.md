---
id: T-1505
title: code: the dialogue box becomes a bottom sheet in portrait
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1504, T-1506]
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts, docs/UI-SCALE.md]
---
## Goal
With html[data-portrait='true'] (T-1504) the dialogue box is fixed to the window bottom, fills the band below the canvas (respect env(safe-area-inset-bottom)) and no longer covers the picture strip. Landscape layout unchanged; nothing in landscape tests changes. Remove anything it adds on shutdown. Document in UI-SCALE.md. Run vitest and the gate. Other panels (opening/recap cards, mini-game panels) are follow-ups, not this ticket.
