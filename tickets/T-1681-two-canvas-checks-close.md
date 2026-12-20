---
id: T-1681
title: Record the passed two-canvas checks in docs and accept ADR 0002
kind: docs
status: ready
chapter: none
parent: T-0090
size: S
model: sonnet
priority: high
depends: [T-0095]
files: [docs/RELEASE-CHECKLIST.md, docs/ASSET-LICENSES.md, docs/adr/0002-two-canvases.md, docs/adr/README.md, docs/art/GPU-ART.md]
---
## Goal
Headless QA passed the T-0020 two-canvas checks on 2026-12-20; see "Headless results" in tickets/T-0020-three-spike.md. Bring the docs in line:
- docs/RELEASE-CHECKLIST.md:
  - Row 7 becomes "DONE: ..." and its ticket cell names only T-1681, not T-0060 or T-0096. tools/ci/release-checklist-doc.test.ts checks that every id in a DONE row is done, and T-0060 closes only after this lands. Keep a short evidence note (matrix 30/30, 50 cycles, context-loss, no-WebGL2).
  - Update the prose on lines 7 and 30 that call the check "in review" or "unverified", without naming T-0060 or T-0020 as open.
  - The serial-order note near line 98 says T-0095 is still pending; mark it done.
- docs/ASSET-LICENSES.md:3 still says no licence file exists in the repo, but public/assets/fonts/OFL-Tangerine.txt now ships. Reword this.
- docs/adr/0002-two-canvases.md: set Status to "Accepted (2026-12-20, headless browser checks in T-0020)". Fix lines 22 and 39 so they no longer promise a phone-class check: the phone version was dropped on 2026-12-17 and testing is headless only.
- docs/adr/README.md: row 0002 becomes Accepted.
- docs/art/GPU-ART.md:87: the "T-0020's iPhone check" line becomes true of what exists (there is no phone target).

## Acceptance
- [ ] `corepack pnpm test` passes. This includes release-checklist-doc.test.ts, docs-planned, the docs-links test and gate-steps-doc.test.ts.
- [ ] Typecheck and lint pass. Headless only; no build.
- [ ] Fails-first: before the edit, show that the guard would fail if row 7 said DONE while still naming T-0060 (it is not done). Do not commit that state.

## Notes / DO NOT
- Do not change ticket files; the main session closes T-0020 and T-0060 after landing.
- Docs describe only what exists. Do not touch README.md at the repo root.
