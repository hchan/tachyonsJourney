---
id: T-1260
title: Title and Story scene restart-twice test
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleStory.restart.test.ts]
---
## Goal
Follow EndingScene.restart.test.ts. For TitleScene and StoryScene run create, shutdown, create, shutdown: ui root children and input listener counts equal the pre-create values, no stacked ConfirmDialog or DialogueBox, and a key press after shutdown triggers nothing.
Tests only (docs only edited where a claim is false, and only if the ticket lists them). If a real leak or bug turns up, do not fix it: stop, report it, and give a T-new-* follow-up. Do not touch Director.ts, copy or colours. Never push.
