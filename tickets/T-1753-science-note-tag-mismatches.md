---
id: T-1753
title: Resolve fact tag vs science-note tier mismatches
kind: content
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1752]
files: [docs/SCIENCE-NOTES.md, src/story/scienceNoteLinks.ts, src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch05-ch09.test.ts]
---
## Goal
T-1752 left some facts unlinked because the fact tag differed from the SN row tier. science-fact-checker decided each pair (2026-12-23). Wording drafted by the main session; use it exactly.

1. `ch09.fact.dark`: tag becomes `established` (Planck 2018 measured the split; SN-008 is right). In its body, replace "Nobody knows what the dark parts are. These numbers may change." with "Scientists measured these numbers carefully, but nobody knows what the dark parts are." Update the pin in `ch05-ch09.test.ts` (around lines 86-89, which asserts `best-idea` and "may change") to assert `established` and the new sentence. Link `ch09.fact.dark` → SN-008.
2. SN-007 mixes history and a best idea. Make SN-007 the history row, tier `established`: Einstein added a constant to his equations and is reported to have later called it his biggest blunder. Link `ch09.fact.blunder` → SN-007. Add a new row (next free SN number), tier `best-idea`: a cosmological constant is now one leading idea for dark energy. Link `ch11.fact.dark-energy-idea` → the new row.
3. SN-025 is about "life needs it", so link `ch05.fact.life-guess` → SN-025 (both `best-idea`). Leave `ch05.fact.zone` unlinked.
4. SN-035 is about cosmic strings and vacuum transitions, so link `ch12.fact.strings` and `ch12.fact.phase-again` → SN-035 if both are `what-if`. Leave `ch12.fact.phase` unlinked.
5. Leave `ch11.fact.dark-matter` and `ch11.fact.dark-energy` unlinked (SN-009 corrects a framing they never use).

## Acceptance
- Fails first: the existing scienceNoteLinks test (tier must equal tag) plus the updated ch09 pin fail before the change and pass after.
- Gate green including build.

## Notes / DO NOT
- Change no other fact text or tag. If a linked fact's tag is not as stated above, do not link it; report it.
- Facts with no row at all (listed in T-1752's report) are out of scope.
