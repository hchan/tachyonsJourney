---
id: T-1839
title: The fossil game's words stay off the painted rock layers in a small window
kind: bug
status: ready
chapter: ch08
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1816]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---
## Goal
In `ch08.fossils` at 960x540 and normal text, the intro, the how-to-play line and the live line lie over the painted rock layers. White on tan is hard to read, worst in high contrast, where the layer edges cut through the letters. Seen in the T-1829 screenshots; older than that change. T-1805 already hides the painted layers when large text is too big for one column. Make the same choice whenever the words and the painted layers would overlap, whatever the text size.

## Acceptance
- [ ] Screenshots at 960x540 and 640x360 (200% zoom), normal text, normal and high contrast: no words over the painted layers.
- [ ] 1280x720 and 1024x768 at normal text look the same as before.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT
- Decide from measured boxes, and make sure the decision cannot flip back and forth.
- DO NOT change any wording.
