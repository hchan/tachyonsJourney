---
id: T-1613
title: Story chunk is over its gzip budget on master (19.02 kB vs 19.00 kB)
kind: fix
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/ci/size-check.ts, docs/BUNDLE-SIZE.md]
---
## Goal
`corepack pnpm gate` fails at `size-check` on master 787e96b4: the `story` chunk measures 19.02 kB gzip against a 19.00 kB budget (18.09 kB x 1.05 from T-0552). The growth is the concept-first story text from T-1606 to T-1610, which is meant to load at startup. Re-measure the story chunk with `corepack pnpm build` and the size-check output, then raise the story budget to that measurement + 5%, with a dated note in the comment block as earlier entries do (T-0440, T-0531, T-1405). Do not change the entry, phaser, three or other budgets.

## Acceptance
- `tools/ci/size-check.ts`: `story: Math.round(<measured> * KB * 1.05)` with a dated `2026-12-19 (T-1613)` comment naming T-1606 to T-1610.
- `docs/BUNDLE-SIZE.md` story row shows the new budget and keeps the old value as history (like the entry row).
- Fails first: on the unchanged tree, `corepack pnpm gate` reports `OVER story`; after the change, it passes.
- `tools/ci/size-check.test.ts` and any doc-number check (`reports a doc whose number was changed`) stay green.
