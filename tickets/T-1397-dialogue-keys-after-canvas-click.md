---
id: T-1397
title: Dialogue Enter/Space works after a canvas click
kind: fix
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts, docs/KEYBOARD.md]
---
## Goal
DialogueBox.ts ~114 listens for keys on its own element only; after a click on the canvas focus is on the body and Enter/Space do nothing until Tab. Listen on the document like ChapterOpeningCard.ts:24-43 does, with the same OTHER_MODAL guard: act only when focus is on the body or the box, never when another dialog (pause menu) is open. Tests, failing first: focus on body + Enter keydown on document advances one line; with the box focused one key moves one line only (not two); with a pause dialog open Enter does nothing. Update the docs/KEYBOARD.md row (~line 27). Remove the document listener on destroy.
