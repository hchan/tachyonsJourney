---
id: T-0384
title: Label the build an early preview on the title screen
kind: code
status: ready
chapter: none
size: S
model: sonnet
depends: []
files:
  - src/game/scenes/TitleScene.ts
  - src/game/scenes/TitleScene.test.ts
---

## Goal

The owner chose (D11, 2026-12-01) to ship an early preview with chapter 10 as its placeholder, labelled as such. Show a short, readable DOM label on the title screen, for example "Early preview: one chapter is still being written". The label:
- is DOM text, not canvas text;
- is readable by screen readers;
- scales with the text-size setting;
- is not alarming for ages 9-13;
- is removed on shutdown with the rest of the title DOM.

## Acceptance

- A test asserts the label exists on the title screen and is gone after shutdown. It fails before the change.
- `corepack pnpm gate` exits 0.
