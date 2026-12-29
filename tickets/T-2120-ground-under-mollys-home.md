---
id: T-2120
title: Molly's home stands on the ground
kind: art
status: ready
chapter: ch08-dinosaurs-to-mammals
parent: T-1933
priority: normal
size: M
model: sonnet
depends: [T-2118, T-2119, T-2122]
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts, src/three/stages/backdropPixels.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapterArt.test.ts, docs/THREE-BRIDGE.md]
---

## Goal

In `ch08.home` Molly is "home, safe and snug", but her burrow, the oak and Molly float in space beside a globe. Add one
new backdrop, a quiet woodland floor at dusk, and use it for that beat.

## Acceptance

- [ ] A new id in `BACKDROP_IDS`, `woodland`: soft rounded hills under an evening sky with a few stars, in our palette.
- [ ] In `ch08.home` the oak stands on a hill and the burrow on the ground, with neither foot floating, at 1280x720,
      640x360, 480x270 and a wide window, including when the stage lifts the characters for a tall text panel.
- [ ] Molly, Tachyon and the props stand out clearly. The globe is gone from this beat only.
- [ ] No flashes; still under reduced motion; everything is freed with the stage; high contrast is treated as for other
      backdrops.
- [ ] `chapterArt.test.ts` and the table in `docs/THREE-BRIDGE.md` name it. Other beats and backdrops are unchanged.
- [ ] Before and after pictures at each size above.

## Notes / DO NOT

- Ferns and low plants, not a mown lawn: grass was rare in Molly's time. No dinosaurs, no words.
- `ch08.intro` tells of the whole history of life and keeps its globe.
- Do not edit `ChapterStage.ts`; if the props cannot be made to stand without it, stop and report.
