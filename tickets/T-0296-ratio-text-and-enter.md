---
id: T-0296
title: Ratio mixer text agrees with itself and Enter ignores the open panel
kind: bug
status: ready
chapter: ch09
parent: none
size: S
model: sonnet
depends: [T-0287]
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts, src/core/ratio.ts, src/core/ratio.test.ts, src/story/chapters/ch09-smartest-man.ts]
---
## Goal
Science, tone and disposal reviews (2026-11-30). The text uses 5 : 14, about 2 : 5 and a band, and both "gravity/expansion" and "dark matter/dark energy". Make every line match `TARGET` (currently 2 : 5; the target itself is owner decision T-0089, do not change it). Einstein's 1917 static model used ordinary matter, not dark matter: drop "in Einstein's model" from the game rule. Win line: real dark matter to dark energy is close to 2 : 5 (Planck 2018) and the real universe is not balanced; the push is winning. Simplify the counts line ("Pull: 2. Push: 5. (Up to 9 each.)") and key list. Remove the second "Tap Retry" line (the panel already says it). Bug: Enter on the focused Retry button runs `check()` and counts another miss; ignore keys while the panel is open. Guard `gfx.destroy()` with `if (this.gfx?.scene)`.

## Acceptance
- [ ] Test: Enter while the panel is open does not add a miss.
- [ ] No string in these files mentions 5 : 14.
- [ ] science-fact-checker and dialogue-tone-editor clean.
- [ ] `corepack pnpm gate` exits 0.
