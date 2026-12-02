---
id: T-0602
title: Show the recap under the chapter's last fact card, and say "Fact N of M"
kind: feature
status: ready
chapter: all
parent: T-0466
priority: high
size: M
model: sonnet
depends: [T-0601]
files: [src/game/scenes/ResultScene.ts, src/game/scenes/ResultScene.test.ts, docs/LEARN.md]
---
## Goal
1. On the last card of a chapter's final `facts` step, `ResultScene` also mounts a `ChapterRecapCard` built from `chapterRecap(data.chapter)`. This adds no extra click or screen.
2. Every card shows a visible "Fact N of M" line, and the button's `aria-describedby` points at it.

Both are removed in `teardown`. Read `node_modules/phaser/skills/scenes/SKILL.md` first.
## Acceptance
- [ ] Tests: the recap shows only on the last card of the last facts step, the position line is correct, and shutdown leaves no DOM behind.
- [ ] Add a short recap section to `docs/LEARN.md`.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files
## Notes / DO NOT
- Keep `aria-label="Fact card"` and the Next/Continue button labels exactly as they are. `tools/qa/helpers.ts` and `tools/qa/suites/playthrough.ts` depend on them, and those files are out of scope.
- Do not change the `resolveFacts` or `FactSequence` signatures, which `adapters.test.ts` uses.
- Do not import `CHAPTERS`, so the bundle does not grow.
