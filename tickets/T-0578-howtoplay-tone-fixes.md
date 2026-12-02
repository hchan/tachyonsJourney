---
id: T-0578
title: Tone review fixes - ch03, ch05, ch12 howToPlay
kind: content
status: ready
chapter: all
size: S
model: sonnet
priority: high
parent: T-0466
depends: [T-0561]
files: [src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/chapters/ch05-goldilocks-zone.ts, src/story/chapters/ch12-you-found-me.ts, src/story/howToPlay-keys-b.test.ts]
---

## Goal

`dialogue-tone-editor` review of T-0561. Replace these howToPlay texts exactly:

1. ch03: 'Help Garry jump up through the window in each moving platform. Move with the arrow keys and jump with Space, or use the on-screen buttons.'
2. ch05: 'Move left and right to stay in the just-right zone, not too hot and not too cold. Hold the left or right arrow key, or press the on-screen buttons.'
3. ch12: 'Follow the glowing string past every friend Tachyon met. Hold the up or down arrow key, or touch and drag.'

Update `howToPlay-keys-b.test.ts` only if it pins the old text. If another test pins the old strings, stop and report. Do NOT run Prettier outside these files.

## Acceptance

- [ ] The three texts match exactly; story tests pass.
- [ ] `corepack pnpm gate` exits 0.
