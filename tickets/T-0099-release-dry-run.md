---
id: T-0099
title: Release candidate dry run and owner go/no-go
kind: process
status: blocked
chapter: all
parent: T-0090
size: S
model: opus
depends: [T-0091, T-0092, T-0094, T-0095, T-0226, T-0227, T-0097, T-0060]
files: [docs/RELEASE-CHECKLIST.md]
---
## Goal
Walk the "Release steps" in `docs/RELEASE-CHECKLIST.md` on a clean copy of local `master`
and record each result (command, exit code, date) in that file: gate, release asset check,
e2e on the Pages base, size table, the manual device pass, and a play-through from
chapter 1 to the end with reduced motion on and off. Then ask the owner for "go".

## Acceptance
- [ ] Every Blocker row in the checklist is ticked with evidence, or the run stops and
  names the row.
- [ ] No `TODO(owner)` string in `dist/`.
- [ ] The owner's go (or no-go and why) is quoted in the checklist with the date.

## Notes / DO NOT
- This ticket never pushes and never runs `pages.yml`. After a go, the owner asks the
  main session for the push (`corepack pnpm ci:push-gate`) and runs the Pages workflow.

## Audit note (2026-12-01, superseded by the 2026-12-20 dry run below)
Blocked on owner decisions D4, D9 and D10 (see docs/RELEASE-CHECKLIST.md) and on a person running T-0060 (status review). T-0059 and T-0044 removed from `depends`.

## Dry run 2026-12-20 (main session)
Every dependency is done, and D4, D9 and D10 are decided. The release steps ran headless on a clean clone of 7bfa2cd4, and everything passed: gate, Pages-base build, release-assets, release-todo, smoke on /tachyonsJourney/, and playthroughs with reduced motion on and off. The evidence is recorded by T-1688. Not run: manual Safari and Firefox (testing is headless-only by the owner's rule). The only thing left is the owner's go or no-go; this ticket stays blocked on it.
