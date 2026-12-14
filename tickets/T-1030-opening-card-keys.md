---
id: T-1030
title: Opening card keeps Enter, Space and the Tab trap after focus leaves the card
kind: bug
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/ChapterOpeningCard.ts, src/game/ui/ChapterOpeningCard.test.ts, src/game/keyboardChapter.test.ts, src/game/scenes/StoryScene.memory.test.ts, src/game/screenReaderChapter.test.ts]
---
## Goal
The key listener is on the card, so a click on the canvas kills Enter and frees Tab. Move it to document, act only when focus is on body or inside the card, and remove it in destroy(). Fail-first: focus body, press Enter, expect onContinue; no call while focus is in another dialog; no document listener after destroy().

Verify first that the gap still exists on master; if it does not, make no commit and report that.
