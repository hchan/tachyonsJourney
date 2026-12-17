---
id: T-1497
title: docs: ENDINGS pages say default ending, not canonical
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/story/ENDINGS.md, docs/ENDINGS.md]
---
## Goal
Same owner decision as T-1496 (multiple endings; fate choice stands). In docs/story/ENDINGS.md:
- ~l.19 heading "Canonical ending" becomes "Default ending"; ~l.21 "is canonical" becomes "is the default (`CANONICAL_ENDING`): the ending when no fate choice was made, and the fallback for unknown ids."
- ~l.30 "can set a non-canonical ending" becomes "sets which of the five endings is shown (T-0445)."
- The phases table: heading/row text mentioning T-0055 gets "(dropped)" where T-0055 is dropped; row 1 "Canonical ending only" becomes "Default ending"; any "(planned)" row that belongs to dropped T-0055 becomes "dropped with T-0055". Check ticket status in tickets/done/ before editing.
- ~l.63 E5 "only the canonical one" becomes "only the default (Phase Transition) one"; ~l.64 E6 "block the canonical ending" becomes "block any ending".
In docs/ENDINGS.md ~l.29: "the canonical ending" becomes "the default ending". Leave the `phase-transition` row's `CANONICAL_ENDING` identifier. Verify lines by reading first; edit only these two files. Run `corepack pnpm lint` and the gate.
