---
id: T-new
title: Bring the wormhole caption description in ACCESSIBILITY.md up to date
kind: docs
status: draft
chapter: ch12
parent: T-1933
priority: low
size: S
model: haiku
depends: [T-2097]
files: [docs/ACCESSIBILITY.md]
---
## Goal
The "Sound captions" row in `docs/ACCESSIBILITY.md` describes `WormholeScene` as it was before T-2097.
In a stage shorter than 270 px the scene now does three more things:
- the sound caption goes to the bottom also when the centred line would run into Skip;
- where one 12 px line does not fit, it takes two 12 px lines beside the Privacy link (for example 280 x 158
  with the largest text), where the row says it stays at the top centre;
- the story words move under Skip and Menu, and left of the Privacy link, in letters of 48 down to 12 px.

## Acceptance
- [ ] The row says what `lowCaption` and `fitStory` in `WormholeScene.ts` do, and nothing more.

## Notes / DO NOT
- Docs only. Do not change the scene.
