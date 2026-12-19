---
id: T-1592
title: "Yes ... YES!" shows without literal asterisks
kind: fix
chapter: none
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/ch12-you-found-me.ts, src/story/lint-allow/ch01.ts, src/story/lint-allow/ch11-12.ts, src/story/motifs.test.ts]
---
## Goal
`ch01.spin.2` and `ch12.reunion.14` write the bookend as "*YES!*", but DialogueBox sets textContent, so players see the asterisks. Remove the asterisks from both lines (keep the capital "YES!", which carries the emphasis), remove the `star:ch01.spin.2` and `star:ch12.reunion.14` entries from lint-allow (keep the `caps:` ones), and update motifs.test.ts so it checks "YES!" without asterisks in both and that neither line contains "*". If docs/story/CHAPTERS.md or another test quotes the old text, STOP and report.
## Acceptance
- Fails first: motifs.test.ts asserts no "*" in ch01.spin.2 or ch12.reunion.14.
- The lint-allow counts test stays green.
- The gate is green.
