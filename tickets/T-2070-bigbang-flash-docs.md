---
id: T-2070
title: Docs still describe a Big Bang flash overlay
kind: docs
status: ready
chapter: ch01
parent: none
priority: low
size: S
model: haiku
depends: [T-2060, T-2065, T-2083]
files: [docs/ACCESSIBILITY.md, docs/TESTING.md, docs/REDUCED-MOTION.md]
---
## Goal
T-2060 removed the Big Bang flash rectangle, which never showed. The only brightening left in `BigBangScene` is the glow. Make the docs say so.

## Acceptance
- [ ] `docs/ACCESSIBILITY.md`: the `BigBangScene` reduced-motion row no longer says its flashes are lower and softer. It says the glow rises over 1200 ms, there are no sparks, and the scream fades in.
- [ ] `docs/ACCESSIBILITY.md`, "Flashes (photosensitivity)": the flash constants are described by who still uses them (`WormholeScene`, `src/core/audio/bigbangCue.ts`), and the Big Bang is described as one 450 ms rise of the glow.
- [ ] `docs/TESTING.md`: the `BigBangScene.flashRate.test.ts` entry says it measures what is drawn (sky, clumps, sparks, Tachyon), not flash starts.
- [ ] `docs/REDUCED-MOTION.md`: the `BigBangScene` row says that turning the setting on mid-scene freezes the sparks and fades them over 600 ms, and that Tachyon, if on screen, holds still and fades over 1200 ms.
- [ ] `docs/ACCESSIBILITY.md`, "Focus" part: the point about a click beside an open dialog also covers the Title screen, as T-2083 built it.
- [ ] `docs/TESTING.md` (from T-2075): `castGlyph.test.ts` is no longer said to use inline snapshots. It records the calls with a fake Graphics and asserts on them directly.

## Notes / DO NOT
- Docs only.
