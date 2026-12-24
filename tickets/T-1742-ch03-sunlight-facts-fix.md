---
id: T-1742
title: Fix ch03 sunlight facts after science check
kind: content
status: ready
chapter: ch03
parent: none
priority: high
size: XS
model: sonnet
depends: [T-1734]
files: [src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/glossary.test.ts]
---
## Goal
science-fact-checker found that T-1734's facts are wrong and too vague. Sunlight is not "mostly light we can see": a bit under half of its energy is visible, about half is infrared and a little is ultraviolet. Light also takes tens of thousands of years or more to leave the core, not "thousands", and `ch03.fact.star-core` already says it bumps around. Wording drafted by the main session; use it exactly:

1. `ch03.fact.long-trip` body becomes: "Light made in the Sun's core takes a very long time to get out, tens of thousands of years or more." Title and tag (`established`) stay the same.
2. Replace `ch03.fact.cooling` with `ch03.fact.sunlight` (tag `established`), title 'Light we see and feel', body: "When light finally gets out of the Sun, a bit under half of it is light we can see. Most of the rest is infrared light, which we feel as heat." Update the id in ch03's `facts` beat too. Grep `src/` for `ch03.fact.cooling` first; if it appears in any other file, STOP.

## Acceptance
- Fails first: a test in `glossary.test.ts` asserts that no ch03 fact body contains "mostly light we can see" or "thousands of years or more" without "tens of", and that `ch03.fact.sunlight` exists.
- Gate green, including build.

## Notes / DO NOT
- Do not edit `ch03.fact.star-core`.
