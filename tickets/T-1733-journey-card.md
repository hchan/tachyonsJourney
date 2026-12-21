---
id: T-1733
title: Journey card at the ending - your 12 chapters on the calendar
kind: feature
status: ready
chapter: ch12-you-found-me
parent: none
priority: normal
size: M
model: sonnet
depends: [T-1731]
files: [src/core/journeySummary.ts, src/core/journeySummary.test.ts, src/game/ui/JourneyCard.ts, src/game/ui/JourneyCard.test.ts, src/game/scenes/EndingScene.ts, docs/TESTING.md]
---
## Goal
After the ending, show a DOM card that lists each chapter the player finished with its calendar date (from `chapterOpening`) and title, oldest first, so the whole journey is seen as one year. Pure data in `journeySummary.ts`; DOM in `JourneyCard.ts`; EndingScene mounts it with a "Close" button and removes it on shutdown.

## Acceptance
- [ ] Fails first: `journeySummary(chapters)` returns one row per chapter with date or null; `JourneyCard` renders a list with an accessible heading, is keyboard closable, and leaves no DOM nodes after shutdown (EndingScene memory/restart tests stay green).
- [ ] Two new test files listed in `docs/TESTING.md`.
- [ ] Gate: pc-secrets, test, typecheck, lint, depcruise.

## Notes / DO NOT
- Text in the card comes from chapter data; the only new strings are the heading "Your journey through the year" and "Close". No canvas text.
