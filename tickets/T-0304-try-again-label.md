---
id: T-0304
title: Rename the attempt panel Retry button to Try again
kind: content
status: draft
chapter: none
parent: T-0301
size: S
model: sonnet
depends: [T-0277, T-0296, T-0297, T-0299, T-0305, T-0306, T-0307]
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts, src/game/minigames/fusion/FusionGame.test.ts, src/game/minigames/zone/ZoneBandGame.test.ts, src/game/minigames/ratio/RatioMixerGame.test.ts, src/game/minigames/platformer/PlatformerGame.test.ts, src/game/minigames/colourpick/ColourPickGame.test.ts, src/game/minigames/timing/TimingRingGame.test.ts, src/game/minigames/dodge/DodgeGame.test.ts, src/game/minigames/string/StringGame.test.ts, src/game/minigames/testing/sceneHarness.test.ts, src/game/minigames/testing/sceneHarness.ts]
---
## Goal
Split from T-0301 (dialogue-tone-editor, 2026-11-30). The attempt panel button says "Retry"; make it "Try again" (FatalMessage already uses it). `panelButton('Retry')` finds the button by label, so every mini-game test that uses it changes too. Deferred until the builders editing those tests have merged.

## Acceptance
- [ ] Label is "Try again" in `attemptPanel.ts`; all listed tests and the harness doc comment use it.
- [ ] `corepack pnpm gate` exits 0.
- [ ] Ratio howToPlay says "press Mix it", matching the button label (found by the T-0306 builder).
