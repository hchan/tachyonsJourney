---
id: T-1395
title: Director memory test covers every playable chapter
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/Director.memory.test.ts]
---
## Goal
Director.memory.test.ts ~119 uses CHAPTERS[0] only. Run the existing helper over every chapter that has steps (include draft ch10). Acceptance: renderer.info.memory returns to start after each chapter hands over and after returning to the Title, no listeners left; a broken stub stage in a middle chapter makes the test fail. Keep runtime reasonable.
