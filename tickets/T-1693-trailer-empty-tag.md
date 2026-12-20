---
id: T-1693
title: Trailer shows an empty fact-tag outline on shots with no tag
kind: bug
status: ready
chapter: none
parent: T-0058
priority: normal
size: XS
model: sonnet
depends: [T-1692]
files: [src/game/scenes/setpieces/TrailerScene.ts, src/game/scenes/setpieces/TrailerScene.test.ts, tools/qa/suites/trailer.ts, tools/qa/suites/trailer.test.ts]
---
## Goal
The headless `qa trailer` run (T-1692) found a bug. On the last shot ("Tachyon's Journey"), which has no `tag`, an empty yellow pill still shows to the left of the caption. `showShot` sets `tagEl.hidden = true`, but the tag's inline `display: 'inline-block'` overrides the `hidden` attribute, so the element stays visible.

Fix: in `showShot`, also set `tagEl.style.display` to `'none'` when there is no tag, and back to `'inline-block'` when there is one, keeping `hidden` in step. Extend the TrailerScene.test.ts case near line 180 so it also asserts `style.display`. That assertion fails first.

In the QA suite, add a check while the last shot (the title card) is on screen, in the play-to-the-end run: every `[data-role]` caption tag element that has no text must have a computed `display` of `none`. Report a problem otherwise. Put any pure helper in trailer.ts and test it in trailer.test.ts.

## Acceptance
- [ ] The new unit assertion fails before the fix and passes after.
- [ ] `corepack pnpm qa trailer --local` passes headless, and the last end-*.png shows no empty pill.
- [ ] `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- Headless only, `--local` only. No story or caption text changes.
