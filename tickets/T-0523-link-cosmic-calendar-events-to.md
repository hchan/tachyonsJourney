---
id: T-0523
title: Link cosmic calendar events to ch02-ch04
kind: content
status: ready
chapter: ch02
size: S
model: sonnet
priority: normal
parent: T-0466
depends: []
files: [src/story/cosmicCalendar.ts, src/story/cosmicCalendar.test.ts]
---
## Goal
Set `chapterId` on `first-stars` (ch02) and decide what links to ch03 and ch04. Add an event only if the owner approves it.
## Acceptance
- [ ] A test fails without the change: ch02 has at least one calendar event.
## Notes
OWNER: ch03 and ch04 follow one gamma ray rather than a period of history. Should they link to `milky-way`, or stay unlinked?
