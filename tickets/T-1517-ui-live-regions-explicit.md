---
id: T-1517
title: UI live regions set aria-live explicitly
kind: bug
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/ExplorePanel.ts, src/game/ui/ExplorePanel.test.ts, src/game/ui/SaveWarning.ts, src/game/ui/SaveWarning.test.ts, src/game/ui/FeedbackPanel.ts, src/game/ui/FeedbackPanel.test.ts, src/game/ui/ChapterOpeningCard.ts, src/game/ui/ChapterOpeningCard.test.ts]
---
## Goal
Three panels mark changing text with `role="status"` only, which some screen readers ignore: ExplorePanel.ts:181, SaveWarning.ts:24, FeedbackPanel.ts:90. The cosmic calendar line in ChapterOpeningCard (`setCalendar`) can appear after the card is on screen and nothing announces it.
- Add `aria-live="polite"` next to each `role="status"`.
- Put the calendar line inside a polite live region.
Acceptance (fails first): each panel's test asserts its status element has role="status" and aria-live="polite"; a `setCalendar(date)` call after the card is built lands inside a polite live region. All four tests fail on current master.
Do not touch minigames/attemptPanel.ts (the "exactly one live region" mini-game contract).
