---
id: T-1269
title: NO-GAME-OVER per-id harness check
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/noGameOverIds.doc.test.ts]
---
## Goal
Read docs/NO-GAME-OVER.md, MiniGameScene.ts and minigameMap.ts. Drive each id in MINIGAME_SCENES through the harness to the Skip offer and assert Retry and Hint are offered too; the doc's free-first-miss list equals the ids that really get one. Do not duplicate skipKeyboard.
Tests only; no doc, copy or code edits. Show the test red first with a planted fixture. If a doc claim is false or a real bug shows, stop and report it as a T-new-* follow-up. Never push.
