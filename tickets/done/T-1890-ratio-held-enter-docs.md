---
id: T-1890
title: Update the keyboard doc and held-key allow-list for the Ratio Mixer buttons
kind: docs
status: dropped
chapter: ch09
parent: none
priority: low
size: S
model: sonnet
depends: [T-1882]
files: [docs/KEYBOARD.md, src/game/minigames/heldKey.contract.test.ts]
---
## Goal
T-1882 made every Ratio Mixer button cancel an auto-repeating Enter or Space, so a held Enter on a focused + or - button now steps once. Two places still say it keeps stepping: the Ratio mixer row of `docs/KEYBOARD.md` ("each step holds, also Enter on a focused + or - button") and the `RatioMixerGame.Enter` entry of `ALLOWED_HELD` in `heldKey.contract.test.ts`. The M, N, E and R keys are unchanged and still step on every keydown.

## Acceptance
- [ ] `docs/KEYBOARD.md` says Enter and Space on a focused mixer button act once per press.
- [ ] The `Enter` entry under `RatioMixerGame` in `ALLOWED_HELD` is removed and `corepack pnpm exec vitest run src/game/minigames/heldKey.contract.test.ts` is green.

## Notes / DO NOT
- Dropped: folded into T-1869.
- DO NOT remove the `m`, `n`, `e` or `r` entries.
