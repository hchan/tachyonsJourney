---
id: T-0742
title: Load Credits panel lazily from TitleScene to free entry-chunk headroom
kind: task
status: ready
chapter: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.lazyCredits.test.ts]
---
## Goal
The entry chunk is ~30.8 of 31.26 kB gzip. `TitleScene` imports `CreditsPanel` and `creditsSource` statically. Load them with `import()` on click, as it already does for `FactBookPanel`.
## Acceptance
- [ ] Test (fails first): TitleScene has no static import of either module; clicking Credits opens the panel once and a double click is ignored.
- [ ] `corepack pnpm build && corepack pnpm size`: entry gzip drops; put the numbers in the commit message.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
If another entry module still imports them, report and stop. Do not change budgets.
