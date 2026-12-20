---
id: T-1630
title: Make Garry's escape time match the ch06 fact
kind: content
status: draft
chapter: ch04
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch03-ch04-outro.test.ts]
---
## Goal
ch04 line 29 says the escape "took him thousands of years". The ch06 fact (`ch06-circle-of-life.ts` ~line 122) says 10,000 to 170,000 years, so a child reads two answers. Draft for owner: change the ch04 line to "tens of thousands of years, maybe more". Keep the science tag.

## Acceptance
- Fails first: a test fails on the old "thousands of years" and passes on the new wording.
- science-fact-checker and dialogue-tone-editor run. Gate green.
