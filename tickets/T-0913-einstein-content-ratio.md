---
id: T-0913
title: ch09 Einstein grows content as the mix nears 5:14
kind: feature
status: ready
chapter: ch09
parent: none
priority: high
size: M
model: sonnet
depends: []
files: [src/core/ratio.ts, src/core/ratio.test.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
README (~:152-153): Einstein becomes content when the dark matter : dark energy mix reaches 5:14. Nothing in ratio.ts or RatioMixerGame.ts mentions him. Add a pure `einsteinMood(mix)` in `src/core/ratio.ts` returning `'puzzled' | 'closer' | 'content'` from the distance to 5:14 (reuse the existing tolerance). In the game, show his mood as live-region text when it changes (not every frame) plus a simple non-colour shape cue. Lines are "draft for owner", ≤ 25 words, warm, no blame.
## Acceptance
- [ ] Tests (fail first): einsteinMood thresholds incl. exactly 5:14 = content; the game posts one line per mood change; shutdown leaves nothing behind.
- [ ] `corepack pnpm gate` exits 0. (Main session runs science-fact-checker, dialogue-tone-editor and three-disposal-reviewer.)
## Notes / DO NOT
No story/chapter file edits; no new assets.
