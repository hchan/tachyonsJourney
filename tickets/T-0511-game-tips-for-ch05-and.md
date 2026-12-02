---
id: T-0511
title: Game tips for ch05 and ch07 (Goldilocks zone, orbits)
kind: content
status: ready
chapter: ch05
parent: T-0466
priority: high
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch05-goldilocks-zone.ts, src/story/chapters/ch07-a-planet-called-earth.ts, src/story/chapters/ch05-ch07-tips.test.ts]
---
## Goal
Add a `tip` FactCard (`chNN.tip.<slug>`, 40 words or fewer, ages 9-13, tagged) to `ch05.game` and `ch07.game`. Each tip teaches a new angle and does not repeat a fact the chapter already has. Ideas: ch05, thousands of planets found around other stars, a few in their star's Goldilocks zone (established). ch07, seasons come from Earth's tilt, not its distance from the Sun (established).
## Acceptance
- [ ] The new test fails without the change: both games have a tip with a valid tag and 40 words or fewer.
- [ ] `science-fact-checker` passes.
