---
id: T-0624
title: Open the recap quiz from the Explore hub
kind: feature
status: ready
chapter: all
parent: T-0466
priority: high
size: M
model: sonnet
depends: [T-0604]
files: [src/game/ui/ExplorePanel.ts, src/game/ui/ExplorePanel.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
Add a fourth Explore button, "Chapter recap quiz". `ExplorePanelOptions` gains an optional `recapGroups`. TitleScene passes `factBook(CHAPTERS, state)` through `openExploreLazy`. The button shows only when `canRecapQuiz(groups)` is true. It loads `RecapQuizPanel` with `import()`, using the same loader pattern as the other three buttons. Closing the quiz brings the hub back.
## Acceptance
- [ ] Failing-first tests: the button is hidden with fewer than 2 finished chapters, and clicking it opens the quiz with those groups
- [ ] The quiz code stays out of the entry chunk: `corepack pnpm build` shows no INEFFECTIVE_DYNAMIC_IMPORT warning
- [ ] `corepack pnpm gate` exits 0
## Notes / DO NOT
DOM text only. Remove every listener on close and on shutdown. Read `node_modules/phaser/skills/scenes/SKILL.md` first.
