---
id: T-1560
title: Chapter quotes part 2 - ch07-ch12 and a quote for every chapter
kind: content
chapter: all
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1559, T-1563]
files: [src/story/chapters/ch07-a-planet-called-earth.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch10-the-runaway-galaxies.ts, src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch12-you-found-me.ts, src/story/chapters/quotes.test.ts, docs/story/CHAPTERS.md]
---
## Goal
Finish the chapter quotes from T-1559. Recommended quotes (owner may veto):
- ch07: "A small push can change a whole world."
- ch08: "Small and furry can still go far."
- ch09: "Even a great mind can change its mind."
- ch10: "The further the light, the older the story."
- ch11: "Not knowing is where discovery begins."
- ch12: "Whoever you are, someone is looking for you."
Add a Quote column, or a quotes list, to docs/story/CHAPTERS.md by hand.
## Acceptance
- Fails first: a new quotes.test.ts checks that every chapter in `CHAPTERS` has a quote of 12 words or fewer.
- The gate is green.
