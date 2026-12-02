---
id: T-0521
title: Game tips for ch02, ch03 and ch04
kind: content
status: ready
chapter: ch02
size: S
model: sonnet
priority: high
parent: T-0466
depends: []
files: [src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch02-ch04-tips.test.ts]
---
## Goal
Add a `tip` FactCard (`chNN.tip.<slug>`, 40 words or fewer, tagged) to each of these three chapters' games, in the style of T-0511. Each tip teaches something the chapter doesn't already say. Ideas: ch02, the Sun turns about 600 million tonnes of hydrogen into helium every second (established). ch03, the Sun's core is about 15 million °C (established). ch04, our eyes are most sensitive to green-yellow light (established). Edit only `miniGame.tip`; don't touch steps, bonus games or art.
## Acceptance
- [ ] The new test fails without the change: each game has a tip with a valid tag, 40 words or fewer, an id with the right prefix, and none of fail/lose/lost/wrong/bad/game over.
- [ ] `science-fact-checker` and `dialogue-tone-editor` pass.
