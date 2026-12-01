---
id: T-0226
title: CI job qa-smoke
kind: ci
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0221, T-0222, T-0223, T-0224, T-0225]
files: [.github/workflows/ci.yml]
---
## Goal
QA plan: Opus, 2026-11-30. Raw CDP over Node 22's built-in WebSocket: no new dependency. Browser rules: the runner launches its OWN headless Chrome (--remote-debugging-port=0 + DevToolsActivePort, own throwaway profile, --mute-audio, --autoplay-policy=user-gesture-required); never attaches to an existing browser; kills only the PID it started; ignore ports 9222/9333. Never /tmp.
Separate job, `needs: gate`, not blocking gate (optimistic CI). Build with VITE_E2E=1 VITE_BASE=/tachyonsJourney/, run `qa smoke matrix visual` with the runner's system Chrome, upload qa-artifacts/ with actions/upload-artifact even on failure. Replaces T-0093's CI part. Never push to trigger it without the owner.

## Acceptance
- [ ] Workflow YAML valid; tools/ci workflow tests pass. (A green workflow_dispatch run waits for an owner-approved push.)
- [ ] `corepack pnpm gate` green.
