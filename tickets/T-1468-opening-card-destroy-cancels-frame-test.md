---
id: T-1468
title: ChapterOpeningCard test asserts destroy cancels a pending fade frame
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/ChapterOpeningCard.test.ts]
---
## Goal
Tests only (source is read only). ChapterOpeningCard.ts:131 cancels the fade frame on destroy, but the test's cancelAnimationFrame is a vi.fn() nothing asserts on (test l.75). Mount with reducedMotion: false, destroy, and expect cancelAnimationFrame called once with the frame handle (the fake rAF returns frames.push(f), so assert that exact handle or return a fixed id).
Fails first: delete ChapterOpeningCard.ts:131.
