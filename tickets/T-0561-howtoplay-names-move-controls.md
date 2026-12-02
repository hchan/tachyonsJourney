---
id: T-0561
title: Game instructions name the controls in ch01, ch03, ch04, ch05, ch11 and ch12
kind: content
status: ready
chapter: all
parent: T-0466
priority: high
size: M
model: sonnet
depends: []
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch05-goldilocks-zone.ts, src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch12-you-found-me.ts, src/story/howToPlay-keys-b.test.ts, src/story/chapters/chapters-1-4.test.ts]
---
## Goal
Each `howToPlay` names the keyboard keys and the touch control. Read the real bindings in DodgeGame.ts (~line 210; used by ch01.game and ch11), PlatformerGame.ts (~138), ZoneBandGame.ts (~143) and StringGame.ts (~172). ch04 gets "Click or tap him" and takes over the sentence "Garry is also the only star-shaped particle." from ColourPickGame.ts:84.
## Acceptance
- [ ] A new test checks each of the six `howToPlay` texts for a key name and a touch word, and checks that ch04 mentions "star-shaped". It fails on master.
- [ ] `corepack pnpm gate` exits 0.
