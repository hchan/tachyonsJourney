---
id: T-0921
title: Ratio mixer uses the shared Hint button
kind: task
status: ready
chapter: ch09
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0920]
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts, src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, docs/MINIGAMES.md]
---
## Goal
After T-0920 adds a shared Hint button, remove the ratio mixer's own "Hint" button (RatioMixerGame.ts around :290) so there is only one, and keep its hint text reachable through `spec.hint` or the shared panel.
## Acceptance
- [ ] Fails first: a test asserts exactly one button named "Hint" in the scene DOM.
- [ ] `corepack pnpm gate` exits 0.

## Notes (main session, 2026-12-02)
T-0920 landed with a ratio-mixer opt-out in `MiniGameScene.create` (comment says remove when T-0921 lands) and a matching line in docs/MINIGAMES.md:10. Remove both so ratio uses the shared Hint button, and drop the ratio game's own Hint so there is exactly one.
