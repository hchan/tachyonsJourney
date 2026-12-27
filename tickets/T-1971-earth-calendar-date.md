---
id: T-1971
title: Give chapter 7 Earth's date on the cosmic calendar, not the Milky Way's
kind: bug
status: ready
chapter: ch07
priority: high
size: S
model: sonnet
depends: []
files: [src/story/cosmicCalendar.ts, src/core/chapterOpening.ts, src/core/chapterOpening.test.ts, src/core/chapterOpeningAll.test.ts, src/core/journeySummary.ts, src/core/journeySummary.test.ts]
---

## Goal

A chapter's calendar date is that of its earliest cosmic event. For chapter 7, "A planet called Earth", that is `milky-way`, so the opening card and the journey card at the end say 11 January. A child would read that as the date Earth formed. The date should be the `earth-forms` one, in early September.

## Acceptance

- [ ] Chapter 7's date is the `earth-forms` date on the opening card, the recap line and the journey card. State the exact date in the report.
- [ ] Every other chapter keeps its date, chapter 11's 21 August included.
- [ ] The Milky Way event still shows in the cosmic calendar and still names chapter 7.
- [ ] The pin in `chapterOpeningAll.test.ts` changes to the new date, and fails without the change.

## Notes / DO NOT

- Plan: one optional field on the event data that marks the event a chapter is dated by; without it, the earliest event still wins.
- DO NOT change any story text, event text, tag or `yearsAgo`.
- Run science-fact-checker on the change. If another test pins the old date, stop and report it.
