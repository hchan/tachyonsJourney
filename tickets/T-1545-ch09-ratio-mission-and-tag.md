---
id: T-1545
title: ch09 ratio mission names the real 2 : 5 mix, and ratio-real is tagged best-idea
kind: content
chapter: ch09-smartest-man
status: ready
priority: high
size: S
model: sonnet
parent: none
depends: [T-1542, T-1544]
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch05-ch09.test.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts, docs/story/CHAPTERS.md]
---
## Goal
Owner decision (2026-12-19), after the science review flagged both as must-fix:
- The ch09.game mission "Mix pull and push until the meter balances." becomes exactly "Mix pull and push to match the real universe: 2 parts dark matter for every 5 parts dark energy." The same string is copied in RatioMixerGame.ts (STANDALONE_INIT), its test, ch05-ch09.test.ts and the docs/story/CHAPTERS.md row (line ~19, edit by hand).
- The `ch09.fact.ratio-real` tag changes from `established` to `best-idea`. It uses the same Planck 2018 numbers as `ch09.fact.dark`, which is `best-idea`. The body text stays the same.
## Acceptance
- Fails first: a test for the new mission and for the ratio-real tag.
- No copy of "until the meter balances" is left in src/ or docs/. The gate is green.
