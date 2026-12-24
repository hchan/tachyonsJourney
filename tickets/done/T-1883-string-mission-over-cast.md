---
id: T-1883
title: The string game's mission line covers the two tug characters at the largest text
kind: bug
status: dropped
chapter: ch12
parent: none
priority: low
size: S
model: sonnet
depends: [T-1868, T-1841]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
In `ch12.game` at 1280x720 and the largest text, the mission line and its dark backing cover part of the two characters' faces at the top of the scene. Seen again while building T-1868; it was there before that ticket. Keep the faces clear of the mission line, or the line clear of the faces.

## Acceptance
- [ ] A test that fails without the change.
- [ ] Before and after screenshots at 1280x720, 1024x768, 900x506 and 640x360, at normal and largest text: the mission line and its backing cover neither face, and still clear Hint, Menu and the string.
- [ ] Normal text at 1280x720 looks the same as before.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT change the shared mission line position used by other games. If this can only be fixed in the 3D stage or shared code, stop and report.
- Never build together with another ticket that edits `StringGame.ts`.

## Dropped

Fixed by T-1895: the faces are clear of the mission line at all four window sizes at normal and largest text. The large and huge text cases at 640x360 are T-1895's follow-up.
