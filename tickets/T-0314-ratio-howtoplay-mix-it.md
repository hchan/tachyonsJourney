---
id: T-0314
title: Ratio howToPlay says "press Mix it" (ch09 story and RatioMixerGame together)
kind: content
status: draft
chapter: 09
parent: T-0304
size: S
model: sonnet
depends: [T-0304]
files: [src/story/chapters/ch09-smartest-man.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
Split from T-0304. The Ratio mixer button reads "Mix it", but howToPlay says "Then press Mix." in both `ch09-smartest-man.ts` (line 117) and `RatioMixerGame.ts` (line 17). A test requires the two strings to be equal, so both must change together; ch09 was outside T-0304's file list.

## Acceptance
- [ ] Both howToPlay strings read "Add 2 dark matter for every 5 dark energy. Then press Mix it."
- [ ] RatioMixerGame.test.ts expects the new string.
- [ ] `corepack pnpm gate` exits 0. Run `science-fact-checker` is not needed (no fact changes).
