---
id: T-0823
title: Add a 200 % text size option
kind: feature
status: ready
chapter: none
parent: none
priority: high
size: M
model: sonnet
depends: [T-0813]
files: [src/story/types.ts, src/core/settings.ts, src/core/settings.test.ts, src/core/save.ts, src/core/save.test.ts, src/game/ui/SettingsPanel.ts, src/game/ui/SettingsPanel.test.ts, src/game/ui/applySettings.test.ts]
---
## Goal
Decision (2026-12-01, delegated by owner): add a fourth text size, value `'max'`, label "Biggest (200 %)", scale 2.0.
- `src/story/types.ts:159` `TextSize` union gains `'max'` (shared file: only that line; no SAVE_VERSION bump, the change is additive).
- `src/core/settings.ts:5-9` scale table gains `max: 2`.
- `src/core/save.ts:48` `sanitiseSettings` reads its allowed sizes from the scale table's keys instead of a hard-coded list.
- `src/game/ui/SettingsPanel.ts:21-27` adds the label and the fourth radio.
## Acceptance
- [ ] Tests (fail first): `textScale('max')` is 2; `sanitiseSettings({ textSize: 'max' })` keeps it and a v2 save holding it survives `migrate`; choosing the new radio calls `onChange({ textSize: 'max' })`; `applySettings` sets root font-size 200%.
- [ ] `corepack pnpm gate` exits 0.
