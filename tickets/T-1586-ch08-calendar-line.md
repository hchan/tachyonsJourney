---
id: T-1586
title: Ch08 puts dinosaurs and people on the cosmic calendar
kind: content
chapter: 8
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch08-calendar.test.ts]
---
## Goal
The cosmic-calendar time contrast (README section 4) lives only in a panel; the story never says it. Add one narrator line in ch08 near the dinosaurs' end (recommended, owner may veto), shape: "If all of time were squeezed into one year, the dinosaurs would vanish on <date>, and people would arrive in the last few minutes of 31 December." Tag established. Dates must agree with `toCalendar` in src/core/cosmicCalendar.ts; the test derives them from that function (66 million years ago; about 300,000 years ago for people) rather than hard-coding.
## Acceptance
- Fails first: ch08-calendar.test.ts finds the line and checks its date matches toCalendar for the dinosaur extinction, and that "31 December" appears.
- The gate is green.
