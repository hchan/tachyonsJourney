---
id: T-1552
title: ch12 mission follows the string to whoever is tugging back
kind: content
chapter: ch12-you-found-me
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1551]
files: [src/story/chapters/ch12-you-found-me.ts, src/story/chapters/ch09-ch12-art.test.ts, src/story/chapters/ch12-friends-memory.test.ts, docs/story/CHAPTERS.md]
---
## Goal
Polish audit (2026-12-19). The string leads to Tera, "where all the strings meet", not back to the start. The ch12 mission (~l.216) "Follow the string back to where it all began." becomes "Follow the string to whoever is tugging back." This keeps Tera a surprise. Update every copy: ch09-ch12-art.test.ts holds the old string, and docs/story/CHAPTERS.md (~l.22) mirrors it (edit by hand).
## Acceptance
- Fails first: a data test for the new mission. No copy of "back to where it all began" is left in src/ or docs/. The gate is green.
