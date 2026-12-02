---
id: T-0960
title: Timing ring: gentle win sparkle
kind: feature
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-0951]
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---
## Goal
Add winSparkle on win as ColourPickGame.ts (~146) does, with reduced motion.
Held-key rule (main session, delegated): confirm/fire/answer keys (Enter, Space, launch, number picks) act once per press and ignore `e.repeat`; movement and step keys (arrows, steering, amount steps) may keep acting while held. Pattern: StringGame.ts ~244, DialogueBox.ts ~210.
## Acceptance
- [ ] Test (fail first): a spy shows winSparkle called once on win with the reduced-motion flag.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer on scene changes.
