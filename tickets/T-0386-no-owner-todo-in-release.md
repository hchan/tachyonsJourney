---
id: T-0386
title: Drop the privacy contact placeholder (D6) and block TODO(owner) in deploys
kind: code
status: ready
chapter: none
size: S
model: sonnet
depends: []
files:
  - public/privacy.html
  - docs/PRIVACY.md
  - tools/ci/release-todo.ts
  - tools/ci/release-todo.test.ts
  - .github/workflows/pages.yml
  - tools/ci/pages-workflow.test.ts
---

## Goal

The owner decided D6 on 2026-12-01: no contact line on the privacy page. Remove the `<h2>Contact</h2>` section, including its `TODO(owner)` placeholder, from public/privacy.html. Update docs/PRIVACY.md to match.

Add `tools/ci/release-todo.ts`. It scans a build folder (default `dist/`) for the text `TODO(owner)` and exits 1, listing the files, if any is found; otherwise it exits 0. Run it in `.github/workflows/pages.yml` after the release-assets step.

## Acceptance

- `tools/ci/release-todo.test.ts` (node --test) fails on a temporary folder with a planted `TODO(owner)` and passes on a clean one.
- `pages-workflow.test.ts` asserts the new step comes after release-assets.
- `grep -r 'TODO(owner)' public` finds nothing.
- `corepack pnpm gate` exits 0.
