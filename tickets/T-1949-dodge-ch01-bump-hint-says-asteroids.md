---
id: T-1949
title: ch01 dodge bump message says asteroids, but its hazards are hot clumps
kind: bug
status: ready
chapter: ch01
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/dodge.ts, src/core/dodge.test.ts]
---

## Goal

`hintFor` in `src/core/dodge.ts` gives one message for too many bumps in both dodge games: "That was a lot of bumps. Slide away from the asteroids early and try again." In ch01 the hazards are the "hot, glowing clumps" of the mission text (there are no asteroids that soon after the Big Bang). Make the ch01 message name the clumps; ch11 keeps "asteroids".

Wording for the ch01 message: "That was a lot of bumps. Slide away from the hot clumps early and try again."

## Acceptance

- [ ] A test that fails without the change: the ch01 (`range`) bump message does not say "asteroids"; the ch11 (`star`) one still does.

## Notes / DO NOT

- Player-facing wording: report the before and after text. Do not change rules, speeds or hit areas.
