---
id: T-1216
title: Ban canvas text across src/game and src/three
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/noCanvasText.test.ts]
---
## Goal
CLAUDE.md says readable text is DOM, but only screenReaderChapter.test.ts catches canvas text, for one scene. Add a static scan flagging add.text(, add.bitmapText(, make.text( and GameObjects.Text in non-test files under src/game and src/three, with an allowlist that needs a reason per entry. Red first: a sample string containing this.add.text( is flagged before the real-tree check passes. Do not edit the eslint config.
