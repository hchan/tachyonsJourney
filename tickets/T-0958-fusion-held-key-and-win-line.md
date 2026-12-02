---
id: T-0958
title: Fusion: holding H or L launches once; win line moves into data
kind: bug
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts, src/story/miniGameLines.ts]
---
## Goal
FusionGame.ts ~98-101 launches on every key repeat. The win line (~157-159) is still in the scene (T-0949 and T-0943 crossed); move it into FUSION_LINES in src/story/miniGameLines.ts, byte-identical. No winSparkle (burst() already celebrates).
Held-key rule (main session, delegated): confirm/fire/answer keys (Enter, Space, launch, number picks) act once per press and ignore `e.repeat`; movement and step keys (arrows, steering, amount steps) may keep acting while held. Pattern: StringGame.ts ~244, DialogueBox.ts ~210.
## Acceptance
- [ ] Tests (fail first): keydown-H with {repeat:true} does not launch; the win text equals FUSION_LINES.won and the scene file no longer holds that literal.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer on scene changes.
