---
id: T-0762
title: Load the Settings and Chapter select panels lazily from TitleScene
kind: task
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts, docs/BUNDLE-SIZE.md]
---
## Goal
More entry-chunk headroom. `SettingsPanel.ts` and `ChapterSelectPanel.ts` are imported only by TitleScene and opened by a click. Load them like `openFactBookLazy` / `openCreditsLazy`.
## Acceptance
- [ ] Test (fails first): TitleScene.ts has no non-type import of `../ui/SettingsPanel` or `../ui/ChapterSelectPanel`.
- [ ] With `vi.mock`, per panel: opens after the import resolves; closing before that opens nothing; an import error calls `onClose`.
- [ ] Settings changes still reach `onSettingsChange`; focus returns to the button that opened the panel.
- [ ] BUNDLE-SIZE.md records the new entry gzip and chunks. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not change size budgets or `panels.a11y.contract.test.ts`. If another entry module pulls Settings in, report and stop.
