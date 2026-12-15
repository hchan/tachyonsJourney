---
id: T-1215
title: TESTING.md: point to storyStepRefs.test.ts for setpiece and choice ids
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/TESTING.md]
---
## Goal
The new story structure section says the lint checks nothing about setpiece or choice ids. src/game/storyStepRefs.test.ts (T-1203) does check them (each setpieceId is a key of SETPIECE_SCENES or the default bigbang; choice ids are known). Add one sentence pointing there. Verify against the file.
