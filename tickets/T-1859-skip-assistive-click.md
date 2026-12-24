---
id: T-1859
title: Skip answers a click made by assistive technology
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: M
model: sonnet
depends: []
files: [src/game/scenes/setpieces/TrailerScene.ts, src/game/scenes/setpieces/TrailerScene.test.ts, src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts, src/game/scenes/setpieces/WormholeScene.ts, src/game/scenes/setpieces/WormholeScene.test.ts]
---
## Goal
Skip in the trailer, Big Bang and wormhole scenes ignores a click with `detail: 0` unless a key was pressed first (T-1099). Assistive technology can send exactly such a click with no key press, so Skip may do nothing for those players. Let that click work, and keep what T-1099 was for: a Space or Enter still held from the previous screen must not skip.

## Acceptance
- [ ] A test per scene that fails first: a lone click with `detail: 0` finishes the scene.
- [ ] Tests that a held Enter (repeating keydown) and a held Space (keyup with no fresh keydown) still do not skip. Rewrite the T-1099 tests that assert the old rule, and say which in the report.
- [ ] Checked in headless Chrome with real key events: Space held across the scene change does not skip.
- [ ] Gate green.

## Notes / DO NOT
- The existing keydown and keyup guards may already be enough without the click guard. Prove it before removing the guard.
- DO NOT change the timing or look of any scene.
