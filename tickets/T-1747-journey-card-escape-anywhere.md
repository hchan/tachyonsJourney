---
id: T-1747
title: Journey card closes on Escape wherever focus is
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/ui/JourneyCard.ts, src/game/ui/JourneyCard.test.ts]
---
## Goal
`JourneyCard` listens for Escape only on its own element (`el.addEventListener('keydown', this.onKey)`), so Escape does nothing once focus leaves the card. Listen on the card's `ownerDocument` instead (as `ChapterOpeningCard` does), ignore the key while `otherModalOpen(document)` (from `modalOpen.ts`) is true so the pause menu's Escape does not close the card behind it, and remove the listener in `destroy()`.

## Acceptance
- Fails first: with focus on `document.body`, Escape calls `onClose` once; with another modal open it does not; after `destroy()` it does not.
- Gate green.

## Notes / DO NOT
- Do not edit `modalOpen.ts` or `EndingScene.ts`. If needed, STOP.
