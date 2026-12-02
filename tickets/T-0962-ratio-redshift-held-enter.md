---
id: T-0962
title: Ratio mixer and Redshift: holding Enter counts once
kind: bug
chapter: none
parent: none
status: ready
priority: normal
size: M
model: sonnet
depends: [T-0945, T-0957]
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts, src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
RatioMixerGame.ts ~101 and RedshiftGame.ts ~372 act on every Enter repeat. Ignore repeats for Enter/answer keys; M/N/E/R amount steps may stay held.
Held-key rule (main session, delegated): confirm/fire/answer keys (Enter, Space, launch, number picks) act once per press and ignore `e.repeat`; movement and step keys (arrows, steering, amount steps) may keep acting while held. Pattern: StringGame.ts ~244, DialogueBox.ts ~210.
## Acceptance
- [ ] Tests (fail first): a held Enter gives one mix in Ratio and one answer in Redshift; held step keys still step.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer on scene changes.
