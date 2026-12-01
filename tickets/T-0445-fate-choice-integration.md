---
id: T-0445
title: Fate choice integration (types, save v2, Director, ch12)
kind: feature
status: ready
chapter: ch12
parent: T-0441
size: L
model: sonnet
priority: high
depends: [T-0442, T-0443, T-0444, T-0422, T-0438]
files: [src/story/types.ts, src/core/contracts.ts, src/core/save.ts, src/core/save.test.ts, src/core/chapterSelect.ts, src/game/Director.ts, src/game/Director.test.ts, src/game/scenes/keys.ts, src/game/scenes/registry.ts, src/game/scenes/EndingChoiceScene.ts, src/story/chapters/ch12-you-found-me.ts]
---

## Goal

The only ticket in this epic that edits shared files. Wait for T-0422 and T-0438 to land. (11 files: if the builder finds it too big, stop and ask to split.)

- `src/story/types.ts`: `choice` `StepRef`, `SAVE_VERSION = 2`, `endingsFound`.
- `contracts.ts`, `save.ts`, `save.test.ts`: migration from v1 (`endingsFound = ending ? [ending] : []`, version-0 saves too). An old save with `ending` set must still open the ending screen.
- `chapterSelect.ts`: unlock when `endingsFound` is non-empty, so a rewind does not lock chapter select.
- `Director.ts` and test: the choice step and `tryAnotherEnding()`. Continue must not skip the choice.
- `keys.ts`, `registry.ts`, new `EndingChoiceScene.ts`.
- `ch12-you-found-me.ts`: step 0 becomes the choice step.
- Check exhaustive switches over step kinds, including T-0405 story lint; update `walkthrough.test.ts` and `noGameOver.test.ts` if they check step kinds (edit them only if needed and add them to this ticket's files first).
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first: an old v1 save loads with its ending marked found; the walkthrough reaches all five endings; no path is a game over
- [ ] `corepack pnpm check:post-merge` then gate
- [ ] `corepack pnpm gate` exits 0
- [ ] code-reviewer and science-fact-checker pass
