---
id: T-1257
title: kindWords scanner: comment stripper respects strings
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/kindWords.contract.test.ts]
---
## Goal
stripComments drops // to end of line even inside a string, so say('Wrong // really') loses the closing quote and the shame word is missed; a /* inside a string swallows code. Replace the two regexes with a single-pass tokenizer tracking ', " and backtick strings. Also treat a literal after ? or : as direct when the same statement assigns textContent, innerText or label. Add self-check fixtures for each case plus a URL; existing fixtures pass; a new real-tree hit is allowlisted with a reason and reported. Another ticket (T-1195, T-1184 drafts) may touch allowlist wording in this file later.
Never push. If a result needs a content or budget decision, allowlist or comment with a reason and report; do not edit game copy or raise a budget silently.
