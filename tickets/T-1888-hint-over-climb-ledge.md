---
id: T-1888
title: Hint does not cover a ledge in ch03.game at 640x360 and the largest text size
kind: bug
status: ready
chapter: ch03
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1841]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
Found while building T-1841, which puts "Hint" in the top-left corner in small windows. In `ch03.game` at 640x360 and the largest text, "Hint" covers the left end of the second ledge from the top of the climb. On the win, "Keep going" uses the same corner and its focus ring reaches the same ledge. At 960x540 and the largest text the ledges are clear.

## Acceptance
- [ ] At 640x360 and 900x506, normal and largest text, neither "Hint" nor "Keep going" (with its focus ring) covers a ledge or a player standing on it, over the whole motion of the ledges. Checked by screenshot.
- [ ] The words stay clear of the ledges.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT
- DO NOT hard-code the button size; measure it.
- DO NOT move or restyle the buttons (T-1841).
- The sound caption over the flag ledge is T-1849.
