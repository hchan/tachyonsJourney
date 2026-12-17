---
id: T-1467
title: DialogueBox tests cover full-motion Enter and auto-advance cancel
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/DialogueBox.test.ts]
---
## Goal
Tests only (source is read only). Every key test uses reducedMotion: true. With reducedMotion: false, Enter while a line is still typing must finish that line and stay on it (DialogueBox.ts:225-227). A manual advance while an auto-advance is pending must cancel the timer (:229), and no test shows auto-advance moving to the next line. Use vi.useFakeTimers() with performance faked.
Fails first: delete the if (this.shown < line.text.length) block (Enter skips a line); delete the clearTimeout at :229 (the old timer skips a second line).
