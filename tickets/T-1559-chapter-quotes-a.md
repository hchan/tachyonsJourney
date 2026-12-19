---
id: T-1559
title: Chapter quotes part 1 - quote field, opening card, ch01-ch06
kind: feature
chapter: all
status: ready
priority: normal
size: M
model: sonnet
parent: none
depends: []
files: [src/story/types.ts, src/core/chapterOpening.ts, src/core/chapterOpening.test.ts, src/game/ui/ChapterOpeningCard.ts, src/game/ui/ChapterOpeningCard.test.ts, src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch05-goldilocks-zone.ts, src/story/chapters/ch06-circle-of-life.ts]
---
## Goal
TODO.txt: "for each chapter have a quote". Add an optional `quote?: string` to `Chapter` (a motto, not a science fact, so no tier tag). Show it on the chapter opening card as a DOM `<blockquote>`, read along with the card. Recommended quotes (owner may veto):
- ch01: "Every journey starts with one spin."
- ch02: "Failure is forgivable, but a lack of heart is a loss of hope." (from the owner's TODO line)
- ch03: "Even light has to find its way out."
- ch04: "Look closely: every colour tells a story."
- ch05: "Not too hot, not too cold: just right."
- ch06: "Every ending feeds a new beginning."
## Acceptance
- Fails first: the card shows a blockquote with the chapter's quote, and has none when `quote` is missing.
- The card's teardown leaves no DOM nodes.
- The gate is green.
