---
id: T-1172
title: Unknown chapter id with all chapters finished never shows the ending
kind: code
chapter: none
status: draft
priority: normal
size: S
model: sonnet
depends: [T-1170]
files: [src/core/save.ts, src/core/save.test.ts]
---
## Goal
A v2 save with an unknown chapterId, every chapter finished and ending null loads at the last chapter, step 0, ending null (pinned by T-1170 in save.test.ts). Director.begin's T-0903 repair (show the ending) never runs for it, so the player replays the last chapter instead. Decide the intended resume (likely the ending screen) and fix it, updating the pinned test.
