---
id: T-0612
title: Keep panel-only story data (glossary, discoveries, calendar) out of the startup story chunk
kind: fix
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: []
files: [vite.config.ts, tools/ci/size-check.ts, tools/ci/size-check.test.ts, docs/PERFORMANCE.md]
---

## Goal

Batch 33 went red on size-check alone: the `story` startup chunk reached 19.15 kB gzip against its provisional budget of 19.00 kB, and T-0573 and T-0574 were reverted. The `story` group in `vite.config.ts` (`test: /[\\/]src[\\/]story[\\/]/`, T-0552) puts every `src/story` file in the startup chunk. Yet `glossary.ts`, `discoveries.ts` and `cosmicCalendar.ts` are imported only by the lazy panels (`ExplorePanel`, `WordBookPanel`, `DiscoveriesPanel`; check with grep, and check whether `factBook` and the others are startup-only or panel-only too).

Narrow the `story` group's test so panel-only data modules are left out and fall into their panels' lazy chunks. Keep everything the startup path needs in `story`. Do NOT raise any budget (that is the owner's decision D9). If `size-check.ts` needs a new chunk kind or a name rule for the new lazy data chunks, add it with a test. vite.config.ts is a shared file: this ticket alone edits it. If `docs/PERFORMANCE.md` doesn't exist, find the doc that describes T-0552's chunking and use that instead (say so). Do NOT run Prettier outside these files.

## Acceptance

- [ ] After `corepack pnpm build`, the `story` chunk no longer contains the glossary, discoveries or calendar text (grep dist for a known glossary definition), and its gzip size has dropped; report the before and after sizes.
- [ ] Entry and story stay within budget; budgets are unchanged.
- [ ] `corepack pnpm gate` exits 0.
