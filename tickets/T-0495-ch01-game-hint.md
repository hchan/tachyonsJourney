---
id: T-0495
title: Add kind retry wording to the ch01.game hint
kind: story
status: ready
chapter: ch01-she-said-yes
size: XS
model: sonnet
priority: low
parent: T-0470
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/chapterFlow.test.ts]
---

## Goal

The `ch01.game` hint ("Slide away from the hot clumps early, and stay close to her.") has no retry wording. Add a kind "try again" phrase, in the README voice for ages 9-13, then remove `'ch01.game'` from `KNOWN_FAILURES` in `src/story/chapterFlow.test.ts`.

## Acceptance

- The hint offers another try; the chapterFlow test passes with `KNOWN_FAILURES` empty.
- `corepack pnpm gate` exits 0. Run dialogue-tone-editor after the build.
