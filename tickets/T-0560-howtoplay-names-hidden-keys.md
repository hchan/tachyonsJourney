---
id: T-0560
title: Game instructions name the hidden keys in ch02, ch06 and ch09
kind: content
status: ready
chapter: all
parent: T-0466
priority: high
size: M
model: sonnet
depends: []
files: [src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch06-circle-of-life.ts, src/story/chapters/ch09-smartest-man.ts, src/story/chapters/howToPlay-keys-a.test.ts, src/story/chapters/ch05-ch09.test.ts, src/game/minigames/timing/TimingRingGame.test.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
A child playing with a keyboard can learn every key from the on-screen text. Add the keys to `miniGame.howToPlay`: ch02 tap or H for Harry and L for Helen (FusionGame.ts:91), ch06 tap or Space (TimingRingGame.ts:68), ch09 M/N and E/R plus Enter to mix (RatioMixerGame.ts:78-83). Keep each text to 2 short sentences or fewer.
## Acceptance
- [ ] A new test checks that each `howToPlay` names its keys and a touch word ("tap"/"click"). It fails on master.
- [ ] No new science text. Hint and tip text unchanged.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Leave `extraMiniGames` (bonus games) alone.
