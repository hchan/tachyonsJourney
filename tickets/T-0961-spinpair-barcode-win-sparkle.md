---
id: T-0961
title: Spin pair and Star barcode: gentle win sparkle
kind: feature
chapter: none
parent: none
status: ready
priority: normal
size: M
model: sonnet
depends: [T-0952, T-0953]
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts, src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---
## Goal
Add winSparkle on win in both games, as PlatformerGame.ts does, with reduced motion.
Held-key rule (main session, delegated): confirm/fire/answer keys (Enter, Space, launch, number picks) act once per press and ignore `e.repeat`; movement and step keys (arrows, steering, amount steps) may keep acting while held. Pattern: StringGame.ts ~244, DialogueBox.ts ~210.
## Acceptance
- [ ] Tests (fail first): in each game a spy shows winSparkle called once on win with the reduced-motion flag.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer on scene changes.
