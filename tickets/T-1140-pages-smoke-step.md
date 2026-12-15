---
id: T-1140
title: Run the QA smoke at the base path in pages.yml
kind: task
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: [T-1139]
files: [.github/workflows/pages.yml, tools/ci/pages-workflow.test.ts]
---
## Goal
After release-assets and before the upload, run corepack pnpm qa smoke --local --chrome "$(command -v google-chrome)" --base "/${{ github.event.repository.name }}/" (copy the Chrome pattern from ci.yml qa-smoke). pages-workflow.test.ts asserts the step exists, carries --base and comes after the build step. Acceptance: that test fails before the change.
