---
id: T-1781
title: Title screen no longer says a chapter is unwritten
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
The title screen still says "Early preview: one chapter is still being written". All 12 chapters are approved (chapter 10 on 2026-12-17), so that part is out of date. Noticed while building T-1768.

- Shorten `PREVIEW_LABEL_TEXT` to "Early preview". The label stays, because the playtest and the release decision have not happened yet.
- Fix the comment above it, which still calls chapter 10 a placeholder.

## Acceptance
- Fails first: the label test expects exactly "Early preview".
- Gate green, including build.
