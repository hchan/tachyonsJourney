---
id: T-1567
title: Force game intro moves into ch09 data, shows howToPlay, kinder hint
kind: content
chapter: 9
status: ready
priority: high
size: S
model: sonnet
parent: none
depends: []
files: [src/story/types.ts, src/story/chapters/ch09-smartest-man.ts, src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts, src/story/chapters/ch09-force-text.test.ts]
---
## Goal
Add an optional `intro?: string` to `MiniGameSpec` in types.ts (this batch's only types.ts change). Delete the 59-word `INTRO_LINE` from ForceGame.ts. The intro paragraph shows `spec.intro`, then a visible `spec.howToPlay` line (static, not a live region). Recommended wording (owner may veto):
- ch09 force `intro` (42 words): "A current is electricity flowing along a wire. Near a magnet, its magnetic field pushes the wire! Make a corner with three fingers of your left hand: pointer for the field, N to S, middle for the current, thumb for the push."
- ch09 force `hint` (29 words): "No worries, try again! Make a corner with three fingers of your left hand: pointer for the field, N to S, middle for the current, thumb for the push."
## Acceptance
- Fails first: ch09-force-text.test.ts checks the intro is 45 words or fewer with no "invisible", and the hint is 30 words or fewer with no "Hold up"; a ForceGame test checks the DOM shows both the data intro and `howToPlay`.
- science-fact-checker runs on the change (main session).
- The gate is green.
