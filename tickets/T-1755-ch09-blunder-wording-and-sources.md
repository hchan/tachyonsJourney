---
id: T-1755
title: ch09 "biggest blunder" wording and science-note sources
kind: content
status: ready
chapter: ch09
parent: none
priority: normal
size: XS
model: sonnet
depends: [T-1753]
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch05-ch09.test.ts, docs/story/CAST.md, docs/SCIENCE-NOTES.md]
---
## Goal
science-fact-checker (review of T-1753): Gamow's second-hand quote is "biggest blunder", and the ch09 Planck fact says "suggests" beside "measured". Wording drafted by the main session; use it exactly.

1. ch09 story line (around line 72): "Einstein is said to have called his extra push his greatest blunder, his biggest mistake." becomes "Einstein is said to have called his extra push his biggest blunder, his worst mistake."
2. `ch09.fact.blunder` title becomes 'The biggest blunder'; in its body, "his greatest blunder" becomes "his biggest blunder".
3. `ch09.fact.dark` body becomes: "The European Space Agency's Planck satellite measured that the universe is about 5% ordinary matter (atoms), 27% dark matter and 68% dark energy. Nobody knows yet what the dark parts are." Tag stays `established`.
4. `docs/story/CAST.md`: any "greatest blunder" becomes "biggest blunder".
5. `docs/SCIENCE-NOTES.md`: SN-007 source becomes "Second-hand, via George Gamow, *My World Line* (1970); no direct Einstein record". SN-070 source becomes "NASA Science, Dark Energy page; ESA Planck 2018 results". Add to SN-070's note: "DESI results (2024-25) hint that dark energy may change over time, which is why this is one leading idea, not settled."

## Acceptance
- Fails first: update or add a test that asserts ch09 contains "biggest blunder" and no "greatest blunder", and that `ch09.fact.dark` contains "measured that the universe". If the test needs a file not listed (e.g. `src/story/chapters/ch05-ch09.test.ts`, which pins ch09.fact.dark), STOP and report.
- Gate green including build.
