---
id: T-0437
title: Story-lint fixes in chapters 6, 8 and 9
kind: content
status: ready
chapter: ch06
size: M
model: sonnet
depends: [T-0435]
files: [src/story/chapters/ch06-circle-of-life.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch09-smartest-man.ts, src/story/lint-allow/ch06-09.ts, src/story/chapters/ch05-ch09.test.ts, src/story/story-text-lint.test.ts]
---

## Goal

Fix the 6 keys, including 2 long facts (shorten, keep the tag and the science). Empty the allow file. science-fact-checker and dialogue-tone-editor run after.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`.

## Acceptance

- New tests fail first, then pass. Gate exits 0.
