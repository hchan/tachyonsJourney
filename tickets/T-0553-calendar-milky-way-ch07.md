---
id: T-0553
title: Link the Milky Way calendar event to ch07
kind: content
status: ready
chapter: ch07
size: S
model: sonnet
priority: low
parent: T-0466
depends: [T-0546]
files: [src/story/cosmicCalendar.ts, src/story/cosmicCalendar.test.ts]
---

## Goal

T-0546 found ch07 mentions the Milky Way in a beat and a fact, but `milky-way` is unlinked. Set its `chapterId` to `ch07-a-planet-called-earth` and update T-0546's guard test (which currently asserts it stays unlinked / checks ch04) so the link's chapter text must mention "Milky Way". `moon-forms` stays unlinked. Do NOT run Prettier outside these files.

## Acceptance

- [ ] Test (fails first): `milky-way` links to ch07 and ch07 text mentions the Milky Way.
- [ ] `corepack pnpm gate` exits 0.
