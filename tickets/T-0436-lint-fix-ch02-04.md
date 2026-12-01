---
id: T-0436
title: Story-lint fixes in chapters 2-4
kind: content
status: ready
chapter: ch02
size: M
model: sonnet
depends: [T-0435, T-0424]
files: [src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/lint-allow/ch02-04.ts, src/story/chapters/chapters-1-4.test.ts]
---

## Goal

Fix the 8 keys (3 hints needing a retry cue like "try again", qq, caps, 2 long lines, wink) and empty the allow file. Owner defaults: keep the hint rule; shorten rather than raise limits. Keep meaning and character voice. dialogue-tone-editor runs after.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`.

## Acceptance

- New tests fail first, then pass. Gate exits 0.
