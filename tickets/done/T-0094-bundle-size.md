---
id: T-0094
title: Split vendor chunks and enforce per-chunk size budgets
kind: task
status: done
chapter: none
parent: T-0090
size: M
model: sonnet
depends: []
files: [tools/ci/size-check.ts, tools/ci/size-check.test.ts, docs/BUNDLE-SIZE.md]
---
## Goal
`pnpm build` warns about chunks over 500 kB. Phaser (about 1.2 MB raw) cannot get under
that, and three is already its own lazy chunk (T-0020). Replace the generic warning with
real budgets:
1. Measure first: record every chunk's raw and gzip size in `docs/BUNDLE-SIZE.md`.
2. In `vite.config.ts`, put `phaser` in its own vendor chunk (cacheable across app
   releases) and keep `three` lazy. Vite 8 bundles with Rolldown: check the installed
   Vite docs/types for the chunking option name before writing it.
3. `tools/ci/size-check.ts` reads `dist/` (the Vite manifest or the emitted files) and
   fails (exit 1) when any budget is exceeded. Budgets (gzip), to be confirmed by the
   owner (D9): first load (entry + static imports, three excluded) <= measured + 10%;
   app chunk <= 150 kB; three chunk <= 200 kB. Print a table either way.
4. Add a `size` script and append it to `gate` after `build`. Set
   `build.chunkSizeWarningLimit` to the Phaser chunk budget only once size-check enforces
   budgets, and say so in a comment.

## Acceptance
- [ ] `tools/ci/size-check.test.ts` (node --test) fails a fake dist over budget and passes
  one under it; fails without the script.
- [ ] `corepack pnpm gate` exits 0 and prints the size table; the build shows separate
  phaser, three and app chunks, and `three` is not in the entry's static imports.
- [ ] `docs/BUNDLE-SIZE.md` has before and after numbers.

## Owner decision (2026-12-01)
D9 decided: the budgets above are accepted; "provisional" is dropped from the size-check messages and BUNDLE-SIZE.md.

## Notes / DO NOT
- `package.json` only gains scripts here; no dependency change.
- Lazy-loading mini-game scenes is a follow-up ticket, not this one.
- T-0056 listed `tools/ci/size-check.ts`; this ticket owns it now (main session edits T-0056).

## Plan notes (2026-11-30, supersedes conflicting text above)
Narrowed: measure dist chunks, print a table, exit 1 over budget (budgets as constants, marked provisional until the owner sets them). Vendor chunk split and gate hook move to T-0274. Acceptance: fake dist over budget fails, under passes.
