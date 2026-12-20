---
id: T-1688
title: Record the 2026-12-20 headless release dry run in the checklist
kind: docs
status: ready
chapter: none
parent: T-0090
size: S
model: sonnet
priority: high
depends: []
files: [docs/RELEASE-CHECKLIST.md]
---
## Goal
The main session ran the T-0099 "Release steps" headless, on a fresh clone of local master at 7bfa2cd4 (2026-12-20, laptop, its own headless Chrome). Record the results in docs/RELEASE-CHECKLIST.md as a "Dry run 2026-12-20 (7bfa2cd4)" section (command, exit code, time), and update the rows the evidence closes. Docs describe only what exists.

Evidence (all exit 0):
| Step | Command | Exit | Time |
|---|---|---|---|
| 1 | `corepack pnpm install --frozen-lockfile` | 0 | 01:08 |
| 1 | `corepack pnpm gate` (now ends with the post-build no-network scan, T-1684) | 0 | 01:10, 118 s |
| 2 | `VITE_BASE=/tachyonsJourney/ corepack pnpm build` | 0 | 01:10 |
| 2 | `node tools/ci/release-assets.ts` ("all shipped assets shippable (cleared or owner-made)") | 0 | 01:10 |
| 2 | `node tools/ci/release-todo.ts` ("no TODO(owner) in the build") | 0 | 01:10 |
| 3 | `node tools/qa/run.ts smoke --local --base /tachyonsJourney/` ("smoke: ok") | 0 | 01:10 |
| 5 | `node tools/qa/suites/playthrough.ts --cycles 2` (ch01 to ch12, ending reached, Title memory equals the first reading) | 0 | 01:17, 385 s |
| 5 | the same with `--reduced` (prefers-reduced-motion) | 0 | 01:23, 352 s |

Not run: step 4 (manual desktop Safari and Firefox, keyboard-only play). All testing is headless by the owner's rule (2026-12-19); the headless Chrome matrix (T-1681) and both playthroughs stand in. Say this honestly in the doc. Step 6 (the owner's go, the push, the Pages source flip D12 and the Pages workflow) stays the owner's.

- Blocker row 6 (smoke on the Pages base path): mark it DONE, naming the smoke run. T-0093 is dropped, which the doc test allows.
- Row 11 stays open: T-0099 waits only for the owner's go. Say so.
- Change "Release steps (planned, run by T-0099)" only if the doc test allows it; the steps are now real and were run once.
- Keep tools/ci/release-checklist-doc.test.ts (the T-1677 guard) green: DONE rows name only done or dropped tickets, and row 7 must not name T-0096.

## Acceptance
- [ ] Fails-first is not applicable (docs only). Say so in the report.
- [ ] `corepack pnpm test` (including the release-checklist and docs tests), `node tools/ci/docs-planned.ts`, typecheck and lint pass. Headless only; no build.
