---
id: T-1071
title: Migrate Tab trap to focusCycle: BonusGamesPanel, ChapterOpeningCard, CosmicCalendarPanel, CreditsPanel, DiscoveriesPanel
kind: task
chapter: none
parent: T-1065
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/BonusGamesPanel.ts, src/game/ui/ChapterOpeningCard.ts, src/game/ui/CosmicCalendarPanel.ts, src/game/ui/CreditsPanel.ts, src/game/ui/DiscoveriesPanel.ts]
---
## Goal
Batch A of the panel migration. Migrate the inline Tab focus trap to nextFocusIndex from src/game/ui/focusCycle.ts (added by T-1065), as WordBookPanel and FactBookPanel already do. Behaviour must not change. Where a panel has no Tab or Shift+Tab wrap test, add one to its test file (create it only if none exists and the panel can be tested without a browser). Edit only the listed files.
