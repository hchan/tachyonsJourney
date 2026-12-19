---
id: T-1593
title: ch01 "Yes ... YES!" acts out its stage directions instead of speaking them
kind: content
chapter: ch01
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1592]
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/lint-allow/ch01.ts, src/story/motifs.test.ts]
---
## Goal
`ch01.spin.2` reads "Yes ... (a bit reluctantly) ... YES! (happily, after some thought)". The parenthesised stage directions show inside Girl Tachyon's speech bubble, so players read them as words she says. Split the beat into three lines, keeping the owner's meaning (README.md: reluctant first, happy yes after thinking):
- `ch01.spin.2` (girl-tachyon): "Yes ..."
- `ch01.spin.2b` (narrator): "She thinks it over for a moment. Then her face lights up."
- `ch01.spin.2c` (girl-tachyon): "YES!"
- Also (main session approved): `ch01.wake.4` "Yeah, it's cozy in here. (blush)" becomes girl-tachyon "Yeah, it's cozy in here." plus `ch01.wake.4b` (narrator) "She blushes a little."
Move the `caps:ch01.spin.2` lint-allow entry to `caps:ch01.spin.2c` (keep the comment if any). In motifs.test.ts, point the ch01 YES check at `ch01.spin.2c`, and add a check that no ch01 line text contains "(" or ")". If another test or doc depends on spin.2's text or on ch01's line count, STOP and report.
## Acceptance
- Fails first: the new no-parentheses check fails on the current ch01 text.
- The lint-allow counts test stays green.
- The gate is green.
- Draft wording; dialogue-tone-editor runs after landing. Owner may veto.
