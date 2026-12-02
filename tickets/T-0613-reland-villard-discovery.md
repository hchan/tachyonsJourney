---
id: T-0613
title: Re-land T-0573 (Villard discovery for ch03) after the story chunk fix
kind: content
status: ready
chapter: ch03
size: S
model: sonnet
priority: high
parent: T-0466
depends: [T-0612]
files: [src/story/discoveries.ts, src/story/discoveries.test.ts, docs/SCIENCE-NOTES.md]
---

## Goal

T-0573 was reverted (fff4620) only because the startup story chunk went over budget, which T-0612 fixes. Never merge the old branch. Bring over only its files from the good commit: `git checkout 5e3cead -- src/story/discoveries.ts src/story/discoveries.test.ts docs/SCIENCE-NOTES.md`, then check that the diff against master contains only the Villard entry, the count cap of 18 and the SN-042 row (master may have moved; re-apply by hand if it has). Do NOT run Prettier outside these files.

## Acceptance

- [ ] The diff against master contains only T-0573's change.
- [ ] `corepack pnpm gate` exits 0, including size-check.
