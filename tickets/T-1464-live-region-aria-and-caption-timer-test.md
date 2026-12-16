---
id: T-1464
title: SoundCaption and EndingScene tests assert aria-live and caption timer replacement
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/SoundCaption.test.ts, src/game/scenes/EndingScene.test.ts]
---
## Goal
`aria-live="polite"` is set at SoundCaption.ts:48 and EndingScene.ts:110 but no test checks it. A newer caption must clear the old hold timer (SoundCaption.ts:68 `stopTimer()`); the test fake in `setup` (~l.33-39) keeps only the latest timer, so it cannot see a stale timer blanking the new caption. Tests only: assert the attribute in both, and replace the fake with one that keeps a list of timers so a stale one can be fired.
Fails first: delete SoundCaption.ts:48, EndingScene.ts:110 or `stopTimer();` at SoundCaption.ts:68; each passes today.
