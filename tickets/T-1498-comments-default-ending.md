---
id: T-1498
title: comments: describe CANONICAL_ENDING as the default ending
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/story/endings.ts, src/story/epilogueCards.ts, src/story/chapters/ch12-you-found-me.ts, src/core/endingPath.ts]
---
## Goal
Comment-only; change no code, no strings shown to players, no identifiers. The fate choice stands (multiple endings), so comments must not say "canonical story":
- src/story/endings.ts ~l.94: "Unknown, null and undefined ids fall back to the default ending (`CANONICAL_ENDING`)."
- src/story/epilogueCards.ts ~l.16: "canonical" becomes "default (`CANONICAL_ENDING`)".
- src/story/chapters/ch12-you-found-me.ts l.3: "ch12: the fate choice; Phase Transition (`CANONICAL_ENDING`) is the default ending. Draft, awaiting owner review."
- src/core/endingPath.ts ~l.4: "the canonical story" becomes "the default ending".
src/story/types.ts has a similar comment (~l.46) but is shared: do not touch it. Verify `git diff` shows comments only; run the gate.
