---
id: T-0056
title: Browser support, size budget and mobile checks
kind: task
status: done
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0005, T-0020]
files: [docs/PERFORMANCE.md, tools/ci/size-check.ts]
---
## Goal
Last two versions of Safari, iOS Safari, Chrome, Firefox; first-chunk size limit (three lazy); orientation, safe areas, pause on hidden tab, 30 fps floor.

## Acceptance
- [ ] `size-check` in the gate.

## Audit note (2026-12-01)
`size` (`tools/ci/size-check.ts`) is in `gate`. The manual device pass is covered by the T-0099 checklist.
