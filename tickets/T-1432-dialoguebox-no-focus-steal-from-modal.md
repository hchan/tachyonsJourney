---
id: T-1432
title: DialogueBox.show() leaves focus alone while a modal is open
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts]
---
## Goal
`show()` always calls `this.element.focus()`. If a story beat starts while the pause menu or a confirm dialog is open, focus leaves the modal and Enter advances the story behind it. Skip the `focus()` call when `[aria-modal="true"]` is in the document. Defensive: it may be unreachable today, so keep the change to that one guard.
Fails first (DialogueBox.test.ts): with the fake document's modal present, `show(lines)` leaves `focused` false; without a modal it is still focused.
