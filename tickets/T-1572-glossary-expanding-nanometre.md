---
id: T-1572
title: Glossary adds Expanding universe and Nanometre
kind: content
chapter: all
status: ready
priority: low
size: XS
model: sonnet
parent: none
depends: []
files: [src/story/glossary.ts, src/story/glossary.test.ts, docs/GLOSSARY.md]
---
## Goal
Ch09 to ch11 teach the expanding universe, and ch04 and ch10 print "nm"; neither is in the glossary. Recommended entries (owner may veto), both `established`:
- Expanding universe [9, 10, 11]: "Space is stretching, so faraway galaxies keep moving further apart."
- Nanometre [4, 10]: "A billionth of a metre. Waves of light we can see are a few hundred nanometres long."
## Acceptance
- Fails first: both terms are present, tagged, with the right chapters, and in GLOSSARY.md; the existing docs-terms test stays green.
- The gate is green.
