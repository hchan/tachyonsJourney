---
id: T-0381
title: "Docs: QA and art share the GPU lane"
kind: docs
status: done
chapter: none
size: S
model: sonnet
depends: [T-0378, T-0379, T-0380]
files: [docs/art/GPU-TRANSPORT.md, docs/TESTING.md, tickets/done/T-0381-docs-gpu-lane.md]
---
## Goal
Describe what T-0378..T-0380 built. GPU-TRANSPORT.md section 9: QA takes `.tj-gpu-lane.lock` (no longer tte's short/full locks), load ceiling 20, memory floor and quiet hours unchanged, exit 75/77 and their detail lines; say plainly that tte's CPU lanes are now protected only by the load and memory guards. Section 5 step 2: art jobs take the lane flock. Section 6: `.tj-gpu.lock` (preflight) is separate from the lane lock. TESTING.md: the fallback detail text and the `fallbackDetail` report field. Use only `<gpu-host-alias>`.

## Acceptance
- [ ] `corepack pnpm gate` passes (docs-links, pc-secrets).
