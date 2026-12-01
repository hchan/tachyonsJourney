---
id: T-new
title: Placeholder minigame Continue button needs pointer-events:auto
kind: code
status: draft
chapter: none
parent: T-0229
size: S
model: sonnet
depends: [T-0229]
files: [src/game/minigames/PlaceholderMiniGame.ts, src/game/minigames/PlaceholderMiniGame.test.ts]
---
## Goal
T-0229 stopped `mountOverlay` forcing `pointer-events:auto`. The stage frame is `none` and the property inherits, so the Placeholder root and its Continue button are now unclickable. Set `pointer-events:auto` on the Continue button (root stays `none`, like the other games) and test it. Land this with or right after T-0229: until then unbuilt chapters cannot continue.

## Acceptance
- [ ] Test: continue button style includes `pointer-events:auto`.
- [ ] `corepack pnpm gate` green.
