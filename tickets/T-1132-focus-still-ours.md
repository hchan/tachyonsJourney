---
id: T-1132
title: Focus restore: PauseMenu guard and focus-still-ours on four panels
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts, src/game/ui/CreditsPanel.ts, src/game/ui/SettingsPanel.ts, src/game/ui/ChapterSelectPanel.ts, src/game/ui/FeedbackPanel.ts, src/game/ui/CreditsPanel.test.ts, src/game/ui/SettingsPanel.test.ts, src/game/ui/ChapterSelectPanel.test.ts, src/game/ui/FeedbackPanel.test.ts]
---
## Goal
From the T-1126 to T-1131 review. PauseMenu returnFocus?.focus?.() is unguarded; the four panels check isConnected only. Apply the ConfirmDialog rule everywhere: restore only if previous.isConnected and activeElement is null, body or inside the panel. Acceptance: focus moved to an outside element is left alone on close; fails first in each file.
