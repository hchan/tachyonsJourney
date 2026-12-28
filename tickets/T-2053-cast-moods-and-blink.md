---
id: T-2053
title: Tachyon can look sad, and closed eyes are curved
kind: task
status: ready
chapter: all
parent: T-1933
priority: normal
size: M
model: sonnet
depends: [T-2044, T-2046]
files: [src/three/cast/castMaterial.ts, src/three/cast/castMaterial.test.ts, src/three/cast/CastOrb.ts, src/three/cast/CastOrb.test.ts, src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts, src/story/types.ts, src/story/chapterArt.test.ts, src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch12-you-found-me.ts, docs/story/CAST.md, src/game/scenes/storyStage.ts, docs/THREE-BRIDGE.md]
---

## Goal

Tachyon smiles while the words say he is lost and all alone, and a blink looks like a flat slot.

- A closed or nearly closed eye is a soft downward curve.
- A `sad` mood: small downturned mouth and a slightly lowered lid. Gentle, never crying.
- A beat's `art` may name moods (`moods: { tachyon: 'sad' }`). Use it for `ch02.alone` and `ch12.intro`.
- From the T-2046 reviews: type `art` in `src/game/scenes/storyStage.ts` as `StagedArt`, so `joined` and `moods` cannot be
  dropped silently. In `docs/THREE-BRIDGE.md`, say that the friends list and the string mini-game read the chapter art, and
  that a `joined` pair follows the order of `cast`.
- Harry's bow tie reads as dark blue `#2B3A67` with white, as in the style bible. It looks violet today.

## Acceptance

- [ ] The default mood renders exactly as before when the eyes are open.
- [ ] Moods are uniforms: no second material or shader per mood, and disposal is unchanged.
- [ ] A test over the story data: every mood belongs to someone in that beat's cast.
- [ ] Before and after pictures at 1280x720, 640x360 and 480x270, plus largest text and high contrast at 1280x720, opened and judged by the builder.

## Notes / DO NOT

- No teeth, no nose. Character against background stays at least 3:1.
- Do not change wording, rules, hit areas, focus order or text layout. Do not loosen an assertion.
