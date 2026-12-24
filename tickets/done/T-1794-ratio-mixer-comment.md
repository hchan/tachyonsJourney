---
id: T-1794
title: Update the ratio wording in the mixer scene comment
kind: docs
status: dropped
chapter: ch09-smartest-man
parent: none
priority: low
size: S
model: haiku
depends: [T-1784]
files: [src/game/minigames/ratio/RatioMixerGame.ts]
---
## Goal
The doc comment on `RatioMixerGame` still says "the ratio is a game rule, not a measurement". T-1784 changed the note and the `src/core/ratio.ts` header: the 2 : 5 mix is measured (`ch09.fact.ratio-real`), and that it balances is the game rule. Say the same here. Comment only.

## Acceptance
- [ ] `git grep -n 'not a measurement' -- src/game/minigames/ratio/RatioMixerGame.ts` finds nothing.
- [ ] `corepack pnpm check:post-merge` is green.

Dropped: T-1793 makes this change.
