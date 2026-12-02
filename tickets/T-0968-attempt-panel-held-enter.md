---
id: T-0968
title: Hint and Try again buttons ignore a held Enter or Space
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---
## Goal
`button()` in attemptPanel.ts builds the Hint button and the Try again / Try it easier / Skip / Close buttons, and listens only to `click`. A held Enter on a focused button repeats the click, so holding Enter on Hint opens and closes the panel again and again (flicker). Add a `keydown` listener on the button: if `e.repeat` and the key is Enter or Space, call `preventDefault()`. Pattern: DialogueBox.ts ~210.
## Acceptance
- [ ] Tests (fail first): a keydown Enter with `repeat: true` on a `button()` has `defaultPrevented === true`; a Space repeat does the same; a keydown Enter with `repeat: false` is not prevented; a click still calls the handler once.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not edit MiniGameScene.ts; the Hint button gets the fix through `button()`. Pointer clicks stay unchanged.
