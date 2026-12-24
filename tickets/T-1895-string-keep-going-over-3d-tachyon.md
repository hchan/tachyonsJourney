---
id: T-1895
title: Keep going covers part of the 3D Tachyon in the string game at the largest text
kind: bug
status: ready
chapter: ch12
parent: none
priority: low
size: S
model: sonnet
depends: [T-1870]
files: [src/three/stages/StringStage.ts, src/three/stages/StringStage.test.ts]
---
## Goal
Found while building T-1870. In `ch12.game` at 640x360 and the largest text, the "Keep going" button that appears on the win sits top left and, with its focus ring, covers the left part of the yellow 3D Tachyon, including part of its face. Hint, in the same corner before the win, stops short of it. The character is drawn by the 3D stage, so `StringGame.ts` cannot move it.

## Acceptance
- [ ] A test that fails without the change.
- [ ] Before and after screenshots of the win at 640x360, 1024x768 and 1280x720 at the largest and normal text: "Keep going" and its focus ring cover neither character's face.
- [ ] If moving or scaling the two characters in the stage can do it, the mission line and its backing cover neither face either (T-1883), at 1280x720, 1024x768, 900x506 and 640x360 at the largest text. Say in the report which sizes this fixes; T-1883 keeps the rest.
- [ ] Normal text at 1280x720 looks the same as before.
- [ ] The stage still frees everything it made on shutdown.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT move or restyle the button.
- Related: T-1883 (the mission line over the same two characters).
