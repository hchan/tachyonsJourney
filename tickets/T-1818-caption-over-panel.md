---
id: T-1818
title: The sound caption does not sit under the attempt panel's first line at the largest text size
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/SoundCaption.ts, src/game/ui/SoundCaption.test.ts, src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---
## Goal
Found while building T-1809, by screenshot; `qa textmax` does not report this.

With Text size largest at 1280x720, after a second miss in `ch01.spin` the attempt panel reaches the top of the stage. Its first line ("Nearly! Have another go.") is printed across the sound caption box ("A soft click") that shows behind it. Other mini-games with a tall panel were not checked.

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, the panel's first line and the caption box do not overlap, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] The caption still shows, and clear of the panel, at normal text size.
- [ ] Gate green.
