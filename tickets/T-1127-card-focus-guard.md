---
id: T-1127
title: ChapterOpeningCard: restore focus only when focus is still ours
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/ChapterOpeningCard.ts, src/game/ui/ChapterOpeningCard.test.ts]
---
## Goal
T-1123 destroy() refocuses the previous element whenever connected, which could steal focus from a successor. Restore only if document.activeElement is inside the card or is body. Acceptance: with focus on another element outside the card, destroy leaves it alone; the existing restore test still passes.
