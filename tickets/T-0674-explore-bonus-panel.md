---
id: T-0674
title: Bonus games sub-panel in the Explore hub (lazy)
kind: feature
status: draft
chapter: none
parent: T-0448
priority: high
size: M
model: sonnet
depends: [T-0672]
files: [src/game/ui/BonusGamesPanel.ts, src/game/ui/BonusGamesPanel.test.ts, src/game/ui/ExplorePanel.ts, src/game/ui/ExplorePanel.test.ts, src/game/ui/panels.a11y.contract.test.ts]
---
## Goal
`ExplorePanelOptions` gains `bonus?: { completed: readonly ChapterId[]; onPlay(id: string): void }`. When `bonus` is set, the hub shows a "Bonus games" button. It loads `BonusGamesPanel` and `core/bonusGames` with `import()` through a new loader, following the same pattern as `recap`. The panel is a modal DOM dialog with one row per game:
- unlocked game: a Play button, at least `HIT_CSS` in size
- locked game: plain text "Finish chapter N to unlock" with no disabled button

Play closes the sub panel and the hub, then calls `onPlay(id)`. Escape and Tab behave as in the other panels. The panel has no motion.
## Acceptance
- [ ] Tests written first: locked and unlocked rows, Play calls `onPlay` once and removes all nodes and listeners, Escape returns to the hub, the a11y contract covers the new panel.
- [ ] `corepack pnpm gate` exits 0, and the entry chunk does not grow.
## Notes / DO NOT
Kind text for ages 9-13. Do NOT run Prettier outside these files.
