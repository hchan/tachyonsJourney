---
id: T-1739
title: Journey card fixes - date order, focus, wording, own slot, real mount tests
kind: code
status: ready
chapter: all
parent: none
priority: high
size: S
model: sonnet
depends: [T-1733]
files: [src/core/journeySummary.ts, src/core/journeySummary.test.ts, src/game/ui/JourneyCard.ts, src/game/ui/JourneyCard.test.ts, src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.memory.test.ts, src/game/scenes/EndingScene.restart.test.ts]
---
## Goal
Review of T-1733 found these problems with the journey card at the ending:

1. **Order.** Rows follow registry order, but each chapter's date is its earliest calendar event, so the dates jump back (ch07 shows 11 January after ch06's 22 September). Sort the rows by calendar date, oldest first, with dateless chapters (ch12) last, keeping registry order for ties. Fix the doc comment.
2. **Focus.** `JourneyCard` focuses its button in the constructor. The card loads late and can take focus from an open pause or settings dialog. Remove the constructor focus. EndingScene focuses the button only when `!otherModalOpen(document)`, the same guard as its initial focus.
3. **Wording** (dialogue-tone-editor):
   - heading `'Your journey through the year'` becomes `'Your journey through the cosmic calendar'`;
   - `close: 'Close'` becomes `close: 'Close journey'`.
4. **Slot.** The journey card gets its own slot after the epilogue cards, so the order doesn't change with import timing.
5. **Real mount tests.** The scene-test FakeEl has no `ownerDocument`, so the card throws inside `.catch` and is never really tested. Give FakeEl an `ownerDocument` and pass `completed`. Assert that the card mounts, is gone after shutdown, and appears exactly once after a restart.

## Acceptance
- Fails first: a test that the dates on the real `CHAPTERS` (all completed) only go forward; a test that ch12 has a null date with the real events.
- Fails first: a test that the card is not focused when a modal is open.
- Fails first: the mount, shutdown and restart tests above.
- The new strings are checked in the tests.
- Gate green, including build.

## Notes / DO NOT
- `src/core` stays pure.
- Do not edit `cosmicCalendar.ts` (T-1736 is changing it).
