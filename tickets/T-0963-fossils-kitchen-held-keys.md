---
id: T-0963
title: Fossil layers and Star kitchen: a held Enter or Space chooses once
kind: bug
chapter: none
parent: none
status: ready
priority: normal
size: M
model: sonnet
depends: [T-0956, T-0945]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts, src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---
## Goal
FossilLayersGame.ts ~409 and StarKitchenGame.ts ~253 (a DOM keydown listener) have no repeat check.
Held-key rule (main session, delegated): confirm/fire/answer keys (Enter, Space, launch, number picks) act once per press and ignore `e.repeat`; movement and step keys (arrows, steering, amount steps) may keep acting while held. Pattern: StringGame.ts ~244, DialogueBox.ts ~210.
## Acceptance
- [ ] Tests (fail first): a held Enter or Space makes one choice in each game.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer on scene changes.
