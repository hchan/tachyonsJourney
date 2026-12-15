---
id: T-1131
title: Panels: guard focus restore with isConnected (Credits, Settings, ChapterSelect, Feedback)
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/CreditsPanel.ts, src/game/ui/SettingsPanel.ts, src/game/ui/ChapterSelectPanel.ts, src/game/ui/FeedbackPanel.ts, src/game/ui/CreditsPanel.test.ts, src/game/ui/SettingsPanel.test.ts, src/game/ui/ChapterSelectPanel.test.ts, src/game/ui/FeedbackPanel.test.ts]
---
## Goal
These four use previous?.focus?.() on close with no isConnected check; FactBook, WordBook and the other panels already guard it. Apply if (previous?.isConnected) previous.focus?.() in each. Acceptance: detach the opener, close, spy on previous.focus: not called, no throw. Fails first.
