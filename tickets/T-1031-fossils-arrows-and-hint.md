---
id: T-1031
title: Fossils: arrow keys work after the free miss and the hint explains the stack
kind: bug
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---
## Goal
After the free miss every fossil is placed, moveFocus builds an empty list and arrows do nothing: make arrows move through the layer buttons. Add a hint line (draft for owner, e.g. 'Pick a layer to lift its fossil out.'). A fossil dropped on a full layer should say which one went back. Needs owner wording; reviewers: dialogue-tone-editor, three-disposal-reviewer.

Verify first that the gap still exists on master; if it does not, make no commit and report that.

Wording (owner delegated "you decide", 2026-12-02): hint line "Pick a layer to lift its fossil out." and, when a dropped fossil sends another back, the status says "<Fossil name> went back to the cards." Use the game's existing fossil display names. Run dialogue-tone-editor and science-fact-checker after.
