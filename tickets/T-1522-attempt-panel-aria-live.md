---
id: T-1522
title: Attempt panel: explicit aria-live next to role=status, with a test
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---
## Goal
`attemptPanel.ts:88` sets `role="status"` only. T-1517 added an explicit `aria-live="polite"` next to `role="status"` on ExplorePanel, SaveWarning, FeedbackPanel and ChapterOpeningCard (older screen readers ignore the implicit value). Do the same here.
Acceptance: a test asserts the panel root has `role="status"` and `aria-live="polite"`; removing the attribute makes it fail (prove via a mutated copy under ~/.scratch, never in place). No other behaviour change.
