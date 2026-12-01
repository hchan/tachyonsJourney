---
id: T-0277
title: Fusion text is true, glossed, and shows the hint on a miss
kind: task
status: ready
chapter: ch02
parent: T-0082
size: S
model: sonnet
files: [src/core/fusion.ts, src/core/fusion.test.ts, src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts, src/story/chapters/ch02-lost-and-alone.ts]
---
## Goal
Science and tone review (2026-11-30). Reuse `hintFor` instead of deleting it: on a miss show `hintFor(state)` instead of clearing the message (FusionGame.ts ~127). Fix the win line (~122): two hydrogen nuclei make deuterium, not helium; e.g. "Fusion! Harry and Helen joined and let out a burst of energy. Many joins like this build helium." Gloss "fuse" (squeeze together into one new atom). ch02 howToPlay and hint say tap both together, but Harry (1600 ms) is slower than Helen (1100 ms) with a 250 ms window, so that always misses: say "Harry is slower. Tap him first, then Helen a moment later." Drop layout words like "top"/"left". Delete `canSkip`/`resultFor` if still unused. Facts keep their established tag.

## Acceptance
- [ ] Test: a miss shows the hint text.
- [ ] science-fact-checker and dialogue-tone-editor clean on the changed text.
- [ ] `corepack pnpm gate` exits 0.
