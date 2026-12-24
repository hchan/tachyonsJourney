---
id: T-1781
title: Remove the stale early preview label from the title screen
kind: bug
status: draft
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
The title screen still says "Early preview: one chapter is still being written". All 12 chapters are approved (chapter 10 on 2026-12-17), so the line is out of date. Noticed while building T-1768.

## Acceptance
- A test that fails without the change: the title screen no longer says a chapter is still being written.
