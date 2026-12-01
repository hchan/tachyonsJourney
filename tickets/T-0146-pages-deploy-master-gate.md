---
id: T-0146
title: Pages deploy runs only from master and only after the full gate
kind: ci
status: review
chapter: none
parent: T-0090
size: S
model: sonnet
depends: []
files: [.github/workflows/pages.yml, tools/ci/pages-workflow.test.ts, docs/RELEASE-CHECKLIST.md]
---
## Goal
The build job gets `if: github.ref == 'refs/heads/master'`, runs `corepack pnpm gate`, then builds again with `VITE_BASE`. Deploy permissions stay `pages: write` and `id-token: write`.

## Acceptance
- [ ] A `node --test` test reads the workflow text and fails without the branch condition or the `gate` step.
- [ ] `corepack pnpm gate` green.

## Notes
- Owner step, not in this ticket: restrict the `github-pages` environment to master in GitHub settings.
- Never push; the workflow only runs after the owner pushes.
