---
id: T-1021
title: Drop draft tickets already done on master
kind: process
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tickets/T-0635-art-job-test-fake-values.md, tickets/T-0771-redshift-contract-ids.md, tickets/T-0987-pause-mission-wiring.md, tickets/T-0988-barcode-held-enter-button.md, tickets/T-0989-colourpick-held-enter.md]
---
## Goal
Set each to `status: dropped` with a Notes line, then git mv into tickets/done/: T-0635 (landed as T-1018), T-0771 (T-0814 already did it), T-0987 (T-0990), T-0988 and T-0989 (T-0991).
## Acceptance
- [ ] `corepack pnpm tickets:lint` no longer lists them.
