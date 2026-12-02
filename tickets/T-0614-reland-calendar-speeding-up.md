---
id: T-0614
title: Re-land T-0574 (ch11 calendar event "Space starts speeding up") after the story chunk fix
kind: content
status: ready
chapter: ch11
size: S
model: sonnet
priority: high
parent: T-0466
depends: [T-0612]
files: [src/story/cosmicCalendar.ts, src/story/cosmicCalendar.test.ts]
---

## Goal

T-0574 was reverted only because the startup story chunk went over budget, which T-0612 fixes. Never merge the old branch. Bring over only its files from the good commit: `git checkout 0b1582c -- src/story/cosmicCalendar.ts src/story/cosmicCalendar.test.ts`, then check that the diff against master contains only the `space-speeds-up` event and its test. Do NOT run Prettier outside these files.

## Acceptance

- [ ] The diff against master contains only T-0574's change.
- [ ] `corepack pnpm gate` exits 0, including size-check.
