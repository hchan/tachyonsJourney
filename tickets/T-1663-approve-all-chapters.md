---
id: T-1663
title: Mark every chapter approved by the owner
kind: content
status: ready
chapter: none
parent: none
priority: high
size: M
model: sonnet
depends: [T-1661]
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch05-goldilocks-zone.ts, src/story/chapters/ch06-circle-of-life.ts, src/story/chapters/ch07-a-planet-called-earth.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch12-you-found-me.ts, src/story/chapters/chapters-1-4.test.ts, src/story/chapters/ch05-ch09.test.ts, src/story/chapters/ch11-war-within-the-universe.test.ts, docs/story/CHAPTERS.md, docs/story/MINIGAME-PLAN.md]
---
## Goal
The owner wrote "approve all chapters" on 2026-12-19. Set `status: 'approved'` in the 11 chapter files that are still `'draft'` (ch10 is already approved). Change no story text. Update the tests that expect `'draft'` to expect `'approved'`, and the status wording in docs/story/CHAPTERS.md and docs/story/MINIGAME-PLAN.md ("approved by the owner 2026-12-19"). If any other test or file depends on a chapter being draft, STOP and report it.

## Acceptance
- Every chapter in CHAPTERS has status 'approved' (add that assertion where the status tests live; it fails first).
- Whole-folder vitest src/story and src/core and src/game, typecheck, lint pass. docs-reviewer afterwards.
