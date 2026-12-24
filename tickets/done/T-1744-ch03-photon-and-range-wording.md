---
id: T-1744
title: ch03 photon and light-trip wording after science check
kind: content
status: done
chapter: ch03
parent: none
priority: normal
size: XS
model: sonnet
depends: [T-1742]
files: [src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/glossary.test.ts, src/story/chapters/chapters-1-4.test.ts]
---
## Goal
science-fact-checker (review of T-1742) found two small wording problems in ch03. Wording drafted by the main session; use it exactly:

1. In `ch03.fact.star-core`, the sentence "Its energy gets shared out into many smaller bits of light, called photons." becomes "Its energy gets shared out into many smaller packets of light. Each packet is called a photon." (The old text implied only the small bits are photons.) Tag stays `established`.
2. `ch03.fact.long-trip` body becomes: "Energy made in the Sun's core takes somewhere between tens of thousands and a few hundred thousand years to reach the surface." Title and tag (`established`) stay the same.

## Acceptance
- Fails first: a test in `glossary.test.ts` asserts that `ch03.fact.star-core` contains "Each packet is called a photon" and that `ch03.fact.long-trip` contains "a few hundred thousand years".
- The existing T-1742 test still passes.
- Gate green, including build.

## Notes / DO NOT
- Change no other fact. If any other test pins the old wording, STOP.
