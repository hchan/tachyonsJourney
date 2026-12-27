---
id: T-1962
title: The "What did we learn?" recap matches the fact card
kind: task
status: draft
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1940]
files: [src/game/ui/ChapterRecapCard.ts, src/game/ui/ChapterRecapCard.test.ts]
---

## Why
T-1940 gave the fact card a left-aligned card look. The recap under the last card of a chapter is still plain centred text, so its bullets sit far from their words (seen at 1280x720 on chapter 11).

## Acceptance
- Bullets sit next to their words.
- The recap looks like it belongs with the fact card, and stays plain black and white in high contrast.
- All text and Continue stay reachable at 640x360 and 480x270 with the largest text.
- No wording, reading order or focus order changes.
