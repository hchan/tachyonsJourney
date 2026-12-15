---
id: T-1204
title: Story structure lint: ids unique, no unused content
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/structure.test.ts]
---
## Goal
New test. Beat ids unique within a chapter; fact ids unique across chapters; every mini-game spec tip.tag valid (today only bonus games are checked); every beat, fact and extra spec used by some step; every non-placeholder chapter main miniGame named by a step. Real data may already fail: keep KNOWN_* lists as chapterFlow.test.ts does, so only new problems fail, and report the known ones in followups. Never edit story content. Red first with fixtures for a duplicate fact id and an unused beat.
