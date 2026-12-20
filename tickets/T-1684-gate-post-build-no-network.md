---
id: T-1684
title: Run the no-network dist scan after build in the gate
kind: ci
status: ready
chapter: none
parent: T-0090
size: S
model: sonnet
priority: normal
depends: []
files: [package.json, tools/ci/gate-steps-doc.test.ts, docs/TESTING.md, docs/RELEASE-CHECKLIST.md, docs/OPTIMISTIC-CI.md]
---
## Goal
The `gate` script (package.json) runs `scan` (which runs `tools/ci/no-network.ts`) before `build`. The external-URL scan of `dist/` therefore sees only a stale `dist/` or none. In T-1681/T-1682, URLs reached the bundle through `LICENSES.md?raw` and were only caught later by chance, from a stale dist.

- Append `&& node tools/ci/no-network.ts` to the end of the `gate` script in package.json (after `node tools/ci/glb-budget.ts`). Change no other script and no dependency.
- In tools/ci/gate-steps-doc.test.ts, add a test that the gate runs a `no-network` step after `build` (`gateSteps` already maps `node tools/ci/no-network.ts` to `no-network`).
- Name the new step in docs/TESTING.md (gate row), the docs/RELEASE-CHECKLIST.md gate bullet, and docs/OPTIMISTIC-CI.md (the `no-network.ts` row "Run by" cell: also the last gate step, after build). The existing gate-steps-doc tests must stay green.

## Acceptance
- [ ] Fails-first: the new test fails before the package.json edit.
- [ ] `corepack pnpm test`, typecheck and lint pass. Headless only; no build, no gate run.
