---
id: T-1156
title: Every DOM button has a 44px hit target (repo-wide guard)
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/hitTarget.contract.test.ts, src/game/ui/ChapterOpeningCard.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/PlaceholderMiniGame.ts]
---
## Goal
Per-panel tickets exist (T-0209, T-0230) but no repo-wide guard. New test reads every non-test .ts under src/game that calls createElement('button') and requires HIT_CSS, min-height:44px or an equivalent reference. Check by hand the four files named (they showed no size reference); fix only those that truly lack one; keep a small allowlist only for buttons verified sized another way, each with a reason. Acceptance: the test is red on a file with an unsized button (show with a temp edit) and green after. Do not change wording.
