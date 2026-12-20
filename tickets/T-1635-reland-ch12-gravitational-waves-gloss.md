---
id: T-1635
title: Re-land the ch12 gravitational-waves gloss with its second test pin
kind: content
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch12-you-found-me.ts, src/story/chapters/ch12-friends-memory.test.ts, src/story/chapters/ch09-ch12-tips.test.ts]
---
## Goal
T-1631 was reverted: `ch09-ch12-tips.test.ts` line 38 pins lowercase 'gravitational waves' and the reviewed text starts a sentence with 'Gravitational waves'. Branch fresh from master, bring over the two T-1631 files with `git checkout 58110f0a -- <files>`, and change the tips test to a case-insensitive match (or 'ravitational waves').

Reviewed text for tip ch12.tip.cosmic-string (tag what-if): "Some scientists wonder if thin cosmic strings might exist. No one has ever seen one. Gravitational waves are tiny ripples in space itself. If cosmic strings are out there, those ripples might help us find them one day."

## Acceptance
- Fails first: the full vitest run of `src/story/chapters` is red on the old test pin with the new text.
- Run `corepack pnpm exec vitest run src/story` before commit, not only the two touched test files. Gate green.
