---
id: T-1834
title: The attempt panel does not open scrolled past its first words at the largest text size
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1818, T-1830, T-1832]
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---
## Goal
Found while building T-1818, by screenshot. At the largest text size the panel is taller than the room below the sound caption. After a second miss, focus moves to "Try it easier", the panel scrolls to show that button, and "Nearly! Have another go." and the whole hint start out of view above. A child has to scroll up to read them. Seen in `ch01.spin` and the barcode game. T-1818 made the panel shorter, so it scrolls further than before. After a first miss at this size, the button under "Try again" also starts partly below the panel's bottom edge in `ch01.spin`, where before T-1818 it fitted.

Keep the words in their own scrolling block and the buttons in a wrapping row that never shrinks. Resetting `scrollTop` alone would leave the focused button out of view.

## Acceptance
- [ ] At largest text, 640x360, 1280x720 and 1024x768, after a first and a second miss: the first line can be seen, and every button is wholly in view. Checked by screenshot.
- [ ] Words that do not fit can be scrolled by keyboard, and that stop has an accessible name. Words that fit add no extra stop.
- [ ] Focus still moves to a button in the panel.
- [ ] The panel stays clear of the sound caption (T-1818) and stays solid (T-1830).
- [ ] A test that fails without the change. Gate green.
