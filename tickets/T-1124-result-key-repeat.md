---
id: T-1124
title: ResultScene: Enter and Space ignore key repeat
kind: task
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/ResultScene.ts, src/game/scenes/ResultScene.test.ts]
---
## Goal
keyHandler bound to keydown-ENTER and keydown-SPACE has no repeat guard; holding Enter flips through every fact card and fires onDone. Take the Phaser event and return when event.repeat or event.originalEvent.repeat is true. Acceptance: emit keydown-ENTER with repeat:true and the card does not advance; a fresh emit advances exactly one card. Fails first.
