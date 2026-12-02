---
id: T-0964
title: Contract test: a confirm key held down counts once in every mini-game
kind: task
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: [T-0951, T-0952, T-0953, T-0958, T-0959, T-0962, T-0963]
files: [src/game/minigames/heldKey.contract.test.ts, src/game/minigames/testing/sceneHarness.ts]
---
## Goal
For each scene in MINIGAME_SCENES, compare one press of each confirm key with one press plus 5 repeats in a fresh scene: screen text and reports must match. Movement/step keys meant to be held (Dodge, String, Platformer, Zone arrows, ratio steps) go on a named allow-list with a reason each. No it.todo (T-0924).
Held-key rule (main session, delegated): confirm/fire/answer keys (Enter, Space, launch, number picks) act once per press and ignore `e.repeat`; movement and step keys (arrows, steering, amount steps) may keep acting while held. Pattern: StringGame.ts ~244, DialogueBox.ts ~210.
## Acceptance
- [ ] Red if any dependency's fix is reverted; green on master after they land.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer on scene changes.
