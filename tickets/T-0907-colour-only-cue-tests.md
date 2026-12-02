---
id: T-0907
title: Colour-only cue tests for Zone, Dodge, String and Platformer
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: M
model: sonnet
depends: []
files: [src/game/minigames/zone/ZoneBandGame.test.ts, src/game/minigames/dodge/DodgeGame.test.ts, src/game/minigames/string/StringGame.test.ts, src/game/minigames/platformer/PlatformerGame.test.ts, docs/ACCESSIBILITY.md]
---
## Goal
Closes Gap 4 in `docs/ACCESSIBILITY.md`. For each of the four games, add a test that every state shown by colour (in zone, hit, reached, safe/danger…) is also given as live-region text or a shape change. Check the real file names first (adjust the files list in your report if a test file name differs). Test and docs only: if a game fails, mark that test `it.todo` with a note and file a `T-new-<slug>` follow-up fix ticket in your report; do not change game code. Update ACCESSIBILITY.md Gap 4 to say what is covered. Read node_modules/phaser/skills graphics-and-shapes and text-and-bitmaptext SKILL.md first.
## Acceptance
- [ ] Each new test fails when the non-colour cue is removed (show this for one game).
- [ ] `corepack pnpm gate` exits 0. (Main session runs docs-reviewer.)
