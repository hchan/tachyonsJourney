---
id: T-1826
title: The barcode game stays readable at 200% zoom and in small windows
kind: bug
status: ready
chapter: ch04
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---
## Goal
Seen in screenshots while building T-1804. Both faults were there before it.

- At 200% zoom (640x360 CSS px) the strip names in `ch04.barcode` run into each other, for
  example "589.0 + 589.6 pair" into "Calcium (key 4)". With Text size largest the whole screen
  overlaps: mission, round line, strip names and the text above the buttons.
- At 960x540 with Text size largest, and at 200% zoom with normal text, the Privacy link covers
  part of the Check button.

Also from the T-1804 leak review:

- The text block scrolls to the current message only when a new message is said. After a resize or a
  text size change in the middle of the game, that message can be out of view until the next one.
- Suspected, so check it first: at the largest text size, Chrome and Firefox may make the scrolling
  block a Tab stop with no name, and Enter on it would run Check. If so, give it a role and a name,
  keep it reachable so it can be scrolled by keyboard, and stop Enter there from running Check.
- Suspected: a click on the block's empty sides may take focus off the current button.
- The restart test restarts only once and counts only keyboard listeners.

## Acceptance
- [ ] After a resize, and after a text size change, the current message is in view again. Any observer
      or listener added for this is removed on teardown.
- [ ] The report says whether each suspected point was real, checked in our own headless browser.
- [ ] The restart test restarts twice and finds no DOM node or listener left after each shutdown.
- [ ] At 640x360 CSS px, normal text, no strip name overlaps another, checked by screenshot.
- [ ] At 960x540, largest text, the Privacy link covers no button.
- [ ] A test that fails without the change.
