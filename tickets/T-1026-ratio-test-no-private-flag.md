---
id: T-1026
title: Ratio test helper stops reading private freeTryUsed
kind: test
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
wrongMix() reads freeTryUsed through a cast. Base it on what a player sees (panel hidden, fail cues). grep freeTryUsed must find nothing in the file.

Test-only: change no game code. Verify first that the gap still exists on master; if it does not, make no commit and report that.
