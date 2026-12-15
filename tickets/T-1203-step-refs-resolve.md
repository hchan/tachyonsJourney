---
id: T-1203
title: Every setpiece and choice id names a real target
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/storyStepRefs.test.ts]
---
## Goal
New test in src/game (story code may not import game code). The Director quietly falls back today: an unknown setpieceId plays the Big Bang, an unknown choiceId is skipped. Each setpieceId must be a key of SETPIECE_SCENES or the documented default bigbang; each choiceId must name a known question set. Do not edit Director.ts. Red first: a fake chapter with a misspelt setpiece id must be reported.
