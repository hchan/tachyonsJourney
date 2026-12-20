---
id: T-1639
title: Opening card must not take focus from an open dialog
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/ChapterOpeningCard.ts, src/game/ui/ChapterOpeningCard.test.ts]
---
## Goal
The card's key handler stands down when another dialog is open (OTHER_MODAL, about lines 14 and 31), but the constructor still calls button.focus() (about line 110). If the pause menu or settings is open when the card mounts, focus leaves that dialog. Only focus the button when no other dialog is open, as DialogueBox does (DialogueBox.ts about line 187).

## Acceptance
- Fails first: a test that builds the card with a fake open dialog and expects the button not to get focus. With no dialog open, focus still goes to the button. Run code-reviewer. Gate green.
