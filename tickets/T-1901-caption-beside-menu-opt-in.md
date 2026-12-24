---
id: T-1901
title: Only the platform games move the sound caption beside Menu
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1849, T-1895]
files: [src/game/ui/SoundCaption.ts, src/game/ui/SoundCaption.test.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts, docs/ACCESSIBILITY.md]
---

## Goal

T-1849 moved the sound caption beside Menu at the largest text size to keep it off the ch03 flag ledge. It did so in every game and story scene. In `ch12.game` that spot is where Girl Tachyon's face is, and "Soft string note" plays there often. Worked out from the screenshots of T-1849 and T-1895; confirm it in a browser first.

Make the place beside Menu something a game asks for, and let only the platform games ask. Everywhere else the caption is centred at full size again.

With that in place, also use it at the smaller text sizes in `ch03.game`, where the longest caption still covers part of the flag ledge or the flag: normal text at 640x360; large text at 640x360 and 900x506; huge text at 640x360, 900x506 and 1024x768.

## Acceptance

- [ ] In `ch12.game` at the largest text, at 640x360, 900x506, 1024x768 and 1280x720, no caption that `ch12.game` can show covers either face. The "sigh" caption is left out: it plays on a miss, and this game has none (it would cover both faces by 14 px at 640x360). Check the list of cues the game can send in the code, shared ones included.
- [ ] In `ch03.game` at all four sizes and every text size, the longest caption covers neither the flag nor the flag ledge, stays on one line, and is clear of Menu, Hint, the mission line and the attempt panel. Checked by screenshot.
- [ ] `ch08`'s climb is no worse than before.
- [ ] The request is taken back on shutdown: after leaving a platform game, across two restarts, the next scene's caption is centred.
- [ ] The "Sound captions" row in `docs/ACCESSIBILITY.md` matches the code.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT

- DO NOT move the ledges or the cast, or change any wording.
- Replaces the T-1849 follow-ups about the smaller text sizes and the docs row.
