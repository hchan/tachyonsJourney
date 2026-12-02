---
id: T-0912
title: ch12 String game opens with two tug-and-answer pulls
kind: feature
status: ready
chapter: ch12
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts, docs/MINIGAMES.md]
---
## Goal
README (~:222-224): Tachyon tugs the string toward the centre and gets an almost instant answer. Today `ch12-you-found-me.ts` (~:57-63) only narrates it; `StringGame.ts` only glides and steers. Add a short opening: the player tugs twice (key/tap on the existing controls); each tug plays the existing string-note sound cue through `SOUND_CUE_EVENT` and posts one live-region line, then the normal glide starts. Lines are "draft for owner", ≤ 25 words, kept in a small constant in StringGame.ts. Reduced motion: no string shake, just a static highlight. Time-based, not per-frame. Skip must still work during the opening. Update docs/MINIGAMES.md's String row.
## Acceptance
- [ ] Tests (fail first): two tugs emit two cues and two live lines, then the glide starts; the opening can be skipped; restart begins with the opening again; reduced motion makes no tweens.
- [ ] `corepack pnpm gate` exits 0. (Main session runs three-disposal-reviewer and dialogue-tone-editor.)
## Notes / DO NOT
Do not edit beads, pads, cueRouter or Director.ts. Read node_modules/phaser/skills input and tweens SKILL.md first.
