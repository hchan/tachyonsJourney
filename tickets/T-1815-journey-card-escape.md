---
id: T-1815
title: Escape closes the journey card when focus is inside it
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1813]
files: [src/game/ui/JourneyCard.ts, src/game/ui/JourneyCard.test.ts, docs/ACCESSIBILITY.md, docs/KEYBOARD.md]
---
## Goal
On the ending screen, Escape never closes the journey card. `PauseMenu` registers its `keydown` listener on the document at start-up, so it runs first and opens the menu; the card's own document listener then sees an open modal and does nothing (`JourneyCard.ts`, `onKey`). Found in code by the review of T-1813, not yet seen in a browser.

- The card listens for `keydown` on its own element instead of the document. Escape with focus inside the card (its Close button) closes it and calls `preventDefault()`; `PauseMenu` already ignores a prevented key, so the menu stays shut.
- Escape anywhere else on the screen opens the pause menu, as on every other screen, and leaves the card alone: the card may be out of sight.
- Ignore a repeated (held) Escape, as `PauseMenu` does.
- `docs/ACCESSIBILITY.md` promises the same focus ring everywhere. Say that the ending screen's title is the exception: it takes focus from script only, cannot be pressed, and shows no ring at normal contrast.
- `docs/KEYBOARD.md`: say what Escape does on the ending screen, if the page covers that screen.

## Acceptance
- Fails first: with a real `PauseMenu` built before the card in the same document, Escape on the card's Close button closes the card and the menu stays closed.
- Escape with focus outside the card opens the menu, and the card stays.
- The listener is gone after `destroy()`.
- Checked once in a headless browser.
- Gate green. a11y-ux-reviewer reviews it.
