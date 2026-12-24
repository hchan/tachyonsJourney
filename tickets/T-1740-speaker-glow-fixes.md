---
id: T-1740
title: Speaker glow fixes - Garry glows as garry-green, shared-speaker tests, reduced-motion scale
kind: code
status: ready
chapter: all
parent: none
priority: normal
size: XS
model: sonnet
depends: [T-1735]
files: [src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts, src/three/cast/CastOrb.ts, src/three/cast/CastOrb.test.ts]
---
## Goal
Review of T-1735 found these problems with the speaker glow:

1. In ch04 and ch05 the stage shows `garry-green`, but Garry's lines use speaker `garry`, so he never glows. In `highlightSpeaker`, when no orb matches the id exactly, light the orb whose id starts with `<id>-` (for example `garry` lights `garry-green`), but only if exactly one orb on stage matches. Shared speakers (`harry-and-helen`, `girl-tachyon`) still light nobody.
2. Add `harry-and-helen` and `girl-tachyon` to the "lights nobody" tests, on a stage that has `harry` and `helen`.
3. Note in `highlightSpeaker`'s comment that StoryScene passes lowercased ids.
4. `CastOrb.setBaseScale` applies the speaking growth without checking reduced motion. Remember the reduced-motion flag from `update()` and apply no growth when it is on.

## Acceptance
- Fails first: `garry` lights `garry-green`; shared ids light nobody; under reduced motion, `setBaseScale` while speaking gives the base scale.
- Gate green.
