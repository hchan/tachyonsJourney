---
id: T-0797
title: docs-planned tests strip CI_SKIP_DOCS_PLANNED from the child env so ci:land checks stay green
kind: ci
status: ready
chapter: none
parent: none
priority: high
size: XS
model: sonnet
depends: [T-0789]
files: [tools/ci/docs-planned.test.ts]
---
## Goal
ci:land runs its checks with `CI_SKIP_DOCS_PLANNED=1` (T-0789). The test "--root with no value or a flag exits 2" in tools/ci/docs-planned.test.ts spawns docs-planned.ts with the parent env, so under land the child skips and exits 0, which makes every land check red (batch 76, log land-check-2026-12-02T03-39-56-405Z). Every spawn in this test file that is not meant to test the skip must pass an env with `CI_SKIP_DOCS_PLANNED` deleted.
## Acceptance
- [ ] Fails first: `CI_SKIP_DOCS_PLANNED=1 node --test tools/ci/docs-planned.test.ts` fails 1 test before the change and passes 7 of 7 after it.
- [ ] `node --test tools/ci/docs-planned.test.ts` still passes 7 of 7.
- [ ] `CI_SKIP_DOCS_PLANNED=1 corepack pnpm gate` exits 0 and `corepack pnpm gate` exits 0.
## Notes / DO NOT
Edit only the test file. Do not change docs-planned.ts, land.ts or package.json.
