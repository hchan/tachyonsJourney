---
id: T-1967
title: Keep the fusion game's text off Harry and Helen at large text sizes
kind: bug
status: ready
chapter: ch02
parent: T-1933
priority: high
size: S
model: sonnet
depends: [T-1942]
files: [src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts]
---

## Goal

At the start of the fusion game the text covers the characters, so a player cannot see who is who:

- Largest text, 1280x720 and 640x360: the mission line covers Harry's face and bow tie.
- Largest text, 640x360: the instructions also cover Helen.
- Normal text, 640x360: the mission line covers the top of Harry.

The plain balls sat in the same places before T-1942.

## Acceptance

- [ ] At 640x360 and 1280x720, normal and largest text, neither character is covered at the start.
- [ ] The text still fits, and a test that fails without the change covers the placement.

## Notes / DO NOT

- This needs the start positions or the text layout to change, which T-1942 ruled out. A tap area follows its start position.
- The mission line comes from `MiniGameScene.ts`, which every mini-game shares. It is not in `files`; add it only if moving Harry is not enough.
- DO NOT change rules, travel times or wording.
