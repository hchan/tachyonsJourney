---
id: T-0884
title: Fusion gets on-screen Launch Harry and Launch Helen buttons
kind: feature
status: ready
chapter: ch02
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts]
---
## Goal
Fusion can only be played by tapping moving canvas atoms or pressing H and L. With no DOM buttons, switch, screen-reader and small-phone players have no reliable way to play. `docs/MINIGAMES.md` already says "the on-screen DOM controls", which the code lacks. Add two DOM buttons that call `tap('harry')` and `tap('helen')`. Labels "Launch Harry" / "Launch Helen" are draft for owner.
## Acceptance
- [ ] A new test fails first: after `build()` there are buttons named "Launch Harry" and "Launch Helen"; clicking both moves the state out of `aiming`; focus starts on "Launch Harry".
- [ ] The buttons use `HIT_CSS` and `uiFont` and set `pointer-events:auto` (the root stays `none`). Still exactly one `aria-live` region. No buttons remain after shutdown.
- [ ] `a11y.contract.test.ts`, `reducedMotion.contract.test.ts` and `textScale.test.ts` stay green. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Keep the H and L keys and the atom taps. Read `node_modules/phaser/skills/input-keyboard-mouse-touch/SKILL.md` first. Main session runs three-disposal-reviewer.
