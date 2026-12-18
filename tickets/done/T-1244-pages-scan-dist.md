---
id: T-1244
title: Pages workflow scans the deployed dist
kind: ci
chapter: none
status: dropped
priority: high
size: S
model: sonnet
depends: [T-1243]
files: [.github/workflows/pages.yml, tools/ci/pages-workflow.test.ts]
---
## Goal
In pages.yml add, after the VITE_BASE build and before upload-pages-artifact: node tools/ci/no-network.ts and node tools/ci/dist-refs.ts dist "/${{ github.event.repository.name }}/". Fails first: add assertions in pages-workflow.test.ts that both steps exist, after 'corepack pnpm build' and before the upload. This ticket is the sole writer of both files. Never push or trigger the workflow.

## Outcome
Dropped: reverted, then re-landed as T-1248.
