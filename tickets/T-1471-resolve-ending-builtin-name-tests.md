---
id: T-1471
title: resolveEnding test falls back for built-in property names
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/story/endings.test.ts]
---
## Goal
Tests only (source read-only). endings.ts:89 isEndingId uses includes on ENDING_IDS; the case table only has '' and 'not-an-ending'. Add 'toString', 'constructor' and '__proto__' and assert the canonical ending comes back.
Fails first: change the includes check to `value in ENDINGS`.
