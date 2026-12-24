---
id: T-1792
title: Say that the journey card has appeared
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-1787]
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts]
---
## Goal
Since T-1787 the ending screen's journey card loads above the focused button and nothing says so, so a screen reader user only finds it by reading back. When the card has mounted, put "Your journey card is above." in the screen's existing polite status line. Focus does not move and no second live region is added.

If a pause or settings dialog is open when the card mounts, still set the line. Clear it when the card closes, unless another message has replaced it.

## Acceptance
- Fails first: after the card mounts, the status line has the new text and focus is still on "Try another ending".
- With no card (load failure or nothing to show), the line stays empty.
- Closing the card clears the line; a newer message is left alone.
- Gate green, including build.
