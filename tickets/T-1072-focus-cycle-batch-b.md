---
id: T-1072
title: Migrate Tab trap to focusCycle: ExplorePanel, FriendsPanel, RecapQuizPanel, TagQuizPanel
kind: task
chapter: none
parent: T-1065
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/ExplorePanel.ts, src/game/ui/FriendsPanel.ts, src/game/ui/RecapQuizPanel.ts, src/game/ui/TagQuizPanel.ts]
---
## Goal
Batch B of the panel migration. Migrate the inline Tab focus trap to nextFocusIndex from src/game/ui/focusCycle.ts (added by T-1065), as WordBookPanel and FactBookPanel already do. Behaviour must not change. Where a panel has no Tab or Shift+Tab wrap test, add one to its test file (create it only if none exists and the panel can be tested without a browser). Edit only the listed files.
