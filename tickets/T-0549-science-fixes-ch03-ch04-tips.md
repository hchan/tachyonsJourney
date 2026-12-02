---
id: T-0549
title: Science review fixes - ch03 and ch04 game tips
kind: content
status: ready
chapter: all
size: S
model: sonnet
priority: high
parent: T-0466
depends: [T-0521]
files: [src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch02-ch04-tips.test.ts]
---

## Goal

`science-fact-checker` review of T-0521. Replace the tip bodies exactly (tags stay `established`):

1. ch03 "A very hot core": "The centre of the Sun is about 15 million degrees Celsius. It is so hot and squeezed that the centres of atoms fuse there. The surface is much cooler, about 5,500 degrees Celsius."
2. ch04 "Eyes love green": "Human eyes are most sensitive to green-yellow light. That is one reason green things stand out so clearly to us in daylight." ("even in dim light" is wrong: rods shift peak sensitivity toward blue-green.)

Update the test only if it pins the old text. Do NOT run Prettier outside these files.

## Acceptance

- [ ] Both texts match exactly; tests pass.
- [ ] `corepack pnpm gate` exits 0.
