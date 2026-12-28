---
id: T-2119
title: The inside of a star looks like the inside of a star
kind: art
status: ready
chapter: ch03-birth-of-gamma-ray
parent: T-1933
priority: normal
size: M
model: sonnet
depends: []
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts, src/three/stages/backdropPixels.ts, docs/THREE-BRIDGE.md]
---

## Goal

Chapter 3 happens inside a star, and Garry "could almost see outside". The `star-core` backdrop shows a small, faint,
greyish ball far away among stars, more like a moon. Make it surround the characters: hot, glowing gas that fills the
view, brightest in the middle.

## Acceptance

- [ ] `star-core` fills the whole view at 16:9 and at wide and narrow windows, with no edge showing and no night sky or
      star points in front of it.
- [ ] It reads as glowing, churning gas: soft round cells, a bright heart, deeper colour towards the edges. Not a cloud,
      a moon or a fire. It keeps to the style bible and has no large saturated red.
- [ ] Tachyon, Garry (violet), Harry and Helen (pale blue) all stand out clearly from it.
- [ ] It still works for `ch02.shine`, where the star has just begun to shine.
- [ ] Fades stay within `MAX_FADE_HZ`; still under reduced motion; everything is freed with the stage; high contrast is
      treated as now.
- [ ] Every other backdrop is unchanged, pixel for pixel. Painting it takes no noticeably longer than `nebula`.
- [ ] Before and after pictures of `ch02.shine`, `ch03.wedding`, `ch03.garry` and `ch03.free` at 1280x720 and 640x360.

## Notes / DO NOT

- Check who else shows `star-core` (the trailer, the endings) and look at those too.
- Star colour: the first stars were hot and blue-white, chapter 3's is younger. A warm white to gold with a blue-white
  heart suits both. No new words.
