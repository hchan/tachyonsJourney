---
id: T-1503
title: copy: the portrait hint no longer asks players to rotate
kind: copy
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [index.html, src/game/ui/indexCss.test.ts, docs/PLAYTEST.md]
---
## Goal
Owner decided (2026-12-16): portrait phones get modals; the game stays playable in portrait, not forced landscape. #rotate-hint in index.html currently says 'This game works best sideways. Turn your device to landscape.' Change it to a neutral suggestion (draft wording for owner: 'Sideways shows a bigger picture.') that does not ask to rotate. Update indexCss.test.ts and PLAYTEST.md step 4 to say portrait stays playable. Keep it DOM text and keep the Privacy link visible (T-1266). Run vitest and the gate.
