---
id: T-0910
title: Dodge range and hit states need a non-colour cue
kind: bug
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts, docs/ACCESSIBILITY.md]
---
## Goal
In `DodgeGame.ts`, in range of the leader is shown only by the ring turning green instead of amber, and a hit that slows Tachyon is shown only by the player fading to alpha 0.5. Add a non-colour cue for each: live-region text on change (not every frame; debounce like the Zone "In the zone" line) or a shape change (for example a dashed or thicker ring, a halo on the slowed player). Then turn the two `it.todo` entries in `DodgeGame.test.ts` into real tests and update Gap 4 and Colour cues in `docs/ACCESSIBILITY.md`.
## Acceptance
- [ ] Both `it.todo` entries are real tests that fail when the cue is removed.
- [ ] `corepack pnpm gate` exits 0.
## Notes (main session)
Prefer a shape cue (thicker or dashed ring when in range, a halo or outline on the slowed player) so no new player-facing text is needed; if you add live-region text, mark it draft for owner, ≤ 25 words. Respect reduced motion (no pulsing). Read node_modules/phaser/skills graphics-and-shapes SKILL.md first. Main session runs three-disposal-reviewer and docs-reviewer.
