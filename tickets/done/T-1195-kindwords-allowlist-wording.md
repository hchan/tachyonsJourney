---
id: T-1195
title: Owner review of three new kind-words allowlist entries
kind: docs
chapter: none
status: dropped
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/kindWords.contract.test.ts]
---
## Goal
T-1194 widened the kind-words scan to all of src/game. Three strings contain shame-list words and are allowlisted with reasons: ui/FatalMessage.ts ("Something went wrong ...", child-visible, about the game not the child), scenes/EndingScene.ts and scenes/storyStage.ts (developer warnings containing "failed"). Wording is the owner's: confirm each, or ask for new copy and then drop the allowlist entry.

Owner said "you decide" (2026-12-15). Decision: keep the wording and the allowlist entries as they are; they describe Garry or the game, not the child.
