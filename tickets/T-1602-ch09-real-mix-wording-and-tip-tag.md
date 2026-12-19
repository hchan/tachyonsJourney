---
id: T-1602
title: ch09 after.1 names the real mix; balance tip tagged best-idea
kind: content
chapter: ch09
status: ready
priority: low
size: XS
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch09-dark-matter.test.ts, src/story/chapters/ch09-ch12-tips.test.ts]
---
## Goal
Two review nits from T-1594 (draft wording for the owner):
- ch09.after.1 "Pull and push, in just the right mix. Together they shape how our universe grows." becomes "Pull and push, mixed just like the real universe. Together they shape how it grows."
- tip `ch09.tip.balance` says "Most scientists think dark matter ..." and ch09.fact.dark is `best-idea`, so change its tag from `established` to `best-idea`.
Lines 25 words or fewer. If another test pins either string or the tag (grep src with --include='*.ts'), STOP and report.
## Acceptance
- Fails first: ch09-dark-matter.test.ts gains checks that after.1 contains "real universe" and that ch09.tip.balance is tagged best-idea; both fail today.
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
