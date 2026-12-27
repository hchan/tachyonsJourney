---
id: T-1961
title: The Menu button can be clicked while a fact card is up
kind: bug
status: draft
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/ResultScene.ts, src/game/scenes/ResultScene.test.ts]
---

## Why
On the facts screen the full-window "Fact card" section and the Menu button both have `z-index: 10`, and the section is added later, so it covers the button. The button shows dimmed, and `elementFromPoint` at its centre does not return it (headless Chrome at 1280x720), so a mouse click cannot open the pause menu. The chapter 12 choice screen gave the same result; check what covers it there.

## Acceptance
- A mouse click on Menu opens the pause menu while a fact card is up.
- The card, the Next button, focus order and keyboard handling stay as they are.
