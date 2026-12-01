---
id: T-0438
title: Story-lint fixes in chapters 11 and 12
kind: content
status: ready
chapter: ch11
size: S
model: sonnet
depends: [T-0435]
files: [src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch12-you-found-me.ts, src/story/lint-allow/ch11-12.ts]
---

## Goal

Fix the 6 keys and empty the allow file. Keep strings that ch11-war-within-the-universe.test.ts checks (the 5%/27%/68% pattern, "In 1998, astronomers found"). science-fact-checker and dialogue-tone-editor run after.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`.

## Acceptance

- New tests fail first, then pass. Gate exits 0.
