---
id: T-2117
title: Tachyon appears on the title screen
kind: art
status: ready
chapter: none
parent: T-1933
priority: normal
size: M
model: sonnet
depends: []
files: [src/three/stages/PlanetStage.ts, src/three/stages/PlanetStage.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts, src/game/scenes/TitleScene.memory.test.ts]
---

## Goal

The title screen shows a turning Earth and stars, but nobody from the story. Add Tachyon, the hero, as the usual 3D
character (`CastOrb`), floating in the empty sky beside the Earth and looking towards the title.

## Acceptance

- [ ] Tachyon is in the open sky at the upper left or upper right of the Earth, big enough to read as a character at
      1280x720 (about 90 to 140 px across), whole face visible, turned a little towards the middle.
- [ ] It never overlaps the title, "Early preview", any button, the Privacy link or a caption, at 1280x720, 1920x1080,
      640x360, 480x270 and with the largest text. Where there is no room it shrinks or is left out.
- [ ] It bobs and blinks as in the story. Reduced motion and high contrast behave as they do for the cast in the story.
- [ ] Graphics memory returns to its earlier value when the title is left, twice over; a half-built stage frees the orb.
- [ ] The Earth, its size and place, the words and the buttons are unchanged. The title still opens as fast as before.
- [ ] Without WebGL2 the title is as it is today.
- [ ] Before and after pictures at each size above.

## Notes / DO NOT

- `CastOrb` shares ref-counted geometry: only its own `dispose()` may free it (see `StringStage.ts` for the pattern).
- A ball away from the middle of the view seems to look outward (perspective): turn it towards the camera first.
- Any new option must be off unless the title asks for it, in case another scene uses `PlanetStage`.
- Do not edit `CastOrb.ts` or `castMaterial.ts`. No new words.
