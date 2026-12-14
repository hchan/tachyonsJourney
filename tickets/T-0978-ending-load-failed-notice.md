---
id: T-0978
title: Kind notice on the Title when the ending could not load
kind: feature
chapter: ch12
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-0976]
files: [src/game/scenes/lazyScenes.ts, src/game/scenes/lazyScenes.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
After T-0976, a failed Ending chunk sends the player to the Title with no explanation (Continue retries it). Pass Title data such as `{ notice: 'ending-unavailable' }` from the fallback, and have the Title show one short DOM line in its live region. Draft for owner (≤ 20 words): "Your ending could not load just now. Press Continue to try again."
## Acceptance
- [ ] Test (fails first): a failed Ending load starts Title with the notice data and the line appears; a normal Title start shows nothing.
- [ ] `corepack pnpm gate` exits 0. Main session runs dialogue-tone-editor.
