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
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts, src/game/minigames/MiniGameScene.ts]
---
## Goal
Found while building T-1818, by screenshot. At the largest text size the panel is taller than the room below the sound caption. After a second miss, focus moves to "Try it easier", the panel scrolls to show that button, and "Nearly! Have another go." and the whole hint start out of view above. A child has to scroll up to read them. Seen in `ch01.spin` and the barcode game. T-1818 made the panel shorter, so it scrolls further than before. After a first miss at this size, the button under "Try again" also starts partly below the panel's bottom edge in `ch01.spin`, where before T-1818 it fitted.

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, the hint can be read when the panel opens, or it is plain that there is more to scroll to. Checked by screenshot.
- [ ] Focus still moves to a button in the panel.
- [ ] The panel stays clear of the sound caption (T-1818).
- [ ] A test that fails without the change.
