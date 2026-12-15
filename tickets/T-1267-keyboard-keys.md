---
id: T-1267
title: KEYBOARD doc keys match the mini-game sources
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/keyboardKeys.doc.test.ts]
---
## Goal
Read docs/KEYBOARD.md and src/game/minigames/*/*Game.ts. For each Mini-games table row, each documented key (arrows, H, L, 1-4, Space, Enter) appears as a key literal in that id's scene source; the holds / once-per-press wording matches heldKey.contract.test.ts. Skip ids with no KEYBOARD.md row (ratio, string, redshift, fossils); report them.
Tests only; no doc, copy or code edits. Show the test red first with a planted fixture. If a doc claim is false or a real bug shows, stop and report it as a T-new-* follow-up. Never push.
