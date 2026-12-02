---
id: T-0974
title: Docs - win sparkle users and the held-key rule match the build
kind: docs
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-0973, T-0964]
files: [docs/ACCESSIBILITY.md, docs/MINIGAMES.md, src/game/minigames/minigamesDoc.test.ts]
---
## Goal
ACCESSIBILITY.md ~85 says the sparkle is "used by Dodge". List every scene that imports `winSparkle`, plus Fusion's own burst. In MINIGAMES.md, add one line stating the held-key rule (confirm, fire and answer keys act once per press; movement keys, including the platformer jump, may be held). Extend minigamesDoc.test.ts so it fails when a scene that imports `winSparkle` is missing from the ACCESSIBILITY.md sentence.
## Acceptance
- [ ] Test (fail first) is red on the current doc text and green after the edit.
- [ ] `corepack pnpm gate` exits 0. Main session runs docs-reviewer.
## Notes / DO NOT
Describe only what is on master.

## Notes (main session, 2026-12-02)
Also fix the stale Zone line in docs/MINIGAMES.md ("Reduced motion is not read by this scene"): ZoneBandGame.ts has onReducedMotionChange. ACCESSIBILITY.md should say the sparkle is used by every mini-game except Fusion (winSparkle.contract.test.ts). Held-key rule is enforced by heldKey.contract.test.ts.
