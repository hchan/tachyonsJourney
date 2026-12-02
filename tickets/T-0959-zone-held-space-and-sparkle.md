---
id: T-0959
title: Zone Band: holding Space or Enter fires once; gentle win sparkle
kind: feature
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
onKeyDown (ZoneBandGame.ts ~175-186) fires on every repeat of Space/Enter; arrows may stay held. The win (~258-261) has no winSparkle; add it as PlatformerGame.ts does, with reduced motion.
Held-key rule (main session, delegated): confirm/fire/answer keys (Enter, Space, launch, number picks) act once per press and ignore `e.repeat`; movement and step keys (arrows, steering, amount steps) may keep acting while held. Pattern: StringGame.ts ~244, DialogueBox.ts ~210.
## Acceptance
- [ ] Tests (fail first): a held Space gives one fire; a win calls winSparkle once with the reduced-motion flag.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer on scene changes.
