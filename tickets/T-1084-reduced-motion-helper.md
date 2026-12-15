---
id: T-1084
title: One shared reduced-motion read for the four set-piece scenes
kind: task
chapter: none
parent: none
status: ready
priority: low
size: M
model: sonnet
depends: [T-1083]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/WormholeScene.ts, src/game/scenes/BigBangScene.ts, src/game/scenes/EndingScene.ts, src/game/reducedMotionRead.ts, src/game/reducedMotionRead.test.ts]
---
## Goal
TitleScene.ts (~737, 837, 871), WormholeScene.ts (~175), BigBangScene.ts (~213) and EndingScene.ts (~256) each repeat a matchMedia('(prefers-reduced-motion: reduce)') fallback, while shell.ts (~77) already puts the combined setting-plus-OS value in the registry. Add one small helper that reads the registry value with a single fallback and use it in the four scenes. Behaviour must not change. Existing scene tests must pass; fix tests that stub matchMedia without the registry only if needed. Leave StoryScene.ts alone.
