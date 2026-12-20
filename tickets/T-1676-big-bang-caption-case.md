---
id: T-1676
title: Big Bang caption in normal case (CSS capitals) and an all-caps check on game strings
kind: code
status: ready
chapter: ch01
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/kindWords.contract.test.ts, src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts]
---
## Goal
`CAPTION_TEXT = 'THE BIG BANG'` (BigBangScene.ts:26) is DOM text, and some screen readers spell an all-caps word letter by letter. Keep the look (decided 2026-12-19 under the owner's autonomy rule): change the text to `'The Big Bang'` and set `textTransform = 'uppercase'` on the caption element. In kindWords.contract.test.ts, add a check over `playerStrings()` that flags words of 3 or more capital letters, with an allow list where each entry gives a reason (for example DNA, ESA, DESI, LIGO). Write that check inline in the contract test; do not import from src/story test files. If BigBangScene.test.ts does not exist or does not check the caption, create or extend it to check that the caption text is "The Big Bang" and its text-transform is uppercase. Don't touch timing, flashes or teardown.

## Acceptance
- Fails first: the new caps check flags `THE BIG BANG` before the scene change.
- Whole-folder vitest on src/game, typecheck and lint pass. code-reviewer and three-disposal-reviewer afterwards.
