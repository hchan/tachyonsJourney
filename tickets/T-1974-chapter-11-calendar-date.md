---
id: T-1974
title: Date chapter 11 by the 1998 discovery on the cosmic calendar
kind: bug
status: ready
chapter: ch11
priority: normal
size: S
model: sonnet
depends: [T-1971]
files: [src/story/cosmicCalendar.ts, src/story/cosmicCalendar.test.ts, src/core/chapterOpeningAll.test.ts, src/core/journeySummary.test.ts, src/game/ui/CosmicCalendarPanel.test.ts]
---

## Goal

Chapter 11's opening card says "Earth year 1998 onward" and "On the cosmic calendar: 21 August". 21 August is when space began to speed up (`space-speeds-up`, 5 billion years ago), but 1998 falls on 31 December. Found by the science check of T-1971.

Add one calendar event for the 1998 discovery, between `runaway-galaxies` and `today`, and mark it with T-1971's `datesChapter` field so chapter 11 is dated by it.

Proposed event: id `speed-up-found`, `yearsAgo: 28` (matches `runaway-galaxies`, 97), tag `established`, title "Scientists spot the speed-up", body "In 1998, scientists shared a surprise. Light from exploding stars very far away was fainter than they expected. That was a clue that space is growing faster and faster."

## Acceptance

- [ ] Chapter 11's date is 31 December on the opening card, the recap line and the journey card, and a test fails without the change.
- [ ] `space-speeds-up` stays as it is and still names chapter 11.
- [ ] Every other chapter keeps its date. State the journey card's new order in the report.
- [ ] The cosmic calendar panel shows the new event, seen in a headless screenshot.

## Notes / DO NOT

- DO NOT change other events or story text. Run science-fact-checker and dialogue-tone-editor on the new text.
- If a test outside this list pins the event count or the old date, stop and report it.
