---
id: T-1564
title: Pass the chapter quote into the opening card in StoryScene
kind: feature
chapter: all
status: ready
priority: normal
size: S
model: sonnet
parent: T-1559
depends: [T-1559]
files: [src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts]
---
## Goal
T-1559 added `Chapter.quote` and the card's blockquote, but `StoryScene.ts` (about line 89) builds the `ChapterOpening` by hand without a quote, so the game does not show it yet. Add `quote: chapter.quote ?? null` there, with a test.
## Acceptance
- Fails first: opening a chapter with a quote shows the blockquote.
- The gate is green.
