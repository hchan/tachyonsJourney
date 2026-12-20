---
id: T-1669
title: Story text lint rejects harsh words (sacrifice, killed, destroyed)
kind: test
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/core/kindWords.ts, src/core/kindWords.test.ts, src/story/story-text-lint.test.ts]
---
## Goal
Decision A4 (AUDIENCE.md): keep "sacrifice" and harsh words out of story text for ages 9-13. Add a `HARSH_WORDS` pattern to src/core/kindWords.ts (whole words, case-insensitive: sacrifice, sacrificed, killed, kill, destroyed, "ripped apart") and a `harsh` rule to the story text lint (src/story/story-text-lint.test.ts), applied to everything the lint already collects. Story data must already pass; if a current approved line trips the rule, STOP and report the line (do not edit story text and do not add a KNOWN entry without reporting). The cosmic calendar ("died out") is not collected by the lint and stays allowed.

## Acceptance
- Fails first: via the lint's test helper (around story-text-lint.test.ts:121), a planted line "Garry made a sacrifice" yields `['harsh:x']`.
- A kind line ("Garry is brave") yields no harsh finding.
- Whole-folder vitest on src/story and src/core, typecheck, lint pass. code-reviewer afterwards.
