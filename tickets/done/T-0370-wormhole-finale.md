---
id: T-0370
title: "Chapter 12 finale: a wormhole and heart set piece"
kind: code
status: done
chapter: ch12
size: M
model: sonnet
depends: []
files: [src/game/scenes/setpieces/WormholeScene.ts, src/game/scenes/setpieces/WormholeScene.test.ts, src/game/scenes/keys.ts, src/game/scenes/lazyScenes.ts, src/game/Director.ts, src/game/Director.test.ts, src/game/scenes/adapters.test.ts, src/story/chapters/ch12-you-found-me.ts, tickets/done/T-0370-wormhole-finale.md]
---
## Goal
The finale's wormhole and heart are only a line of narration (ch12-you-found-me.ts ~159). `Director.ts` (~68-69) sends every set piece to the Big Bang scene.
- **Routing:** the Director chooses the set-piece scene by `setpieceId`, through a small map. Unknown ids keep going to Big Bang.
- **Story data:** ch12 gets `{ kind: 'setpiece', setpieceId: 'wormhole' }` just before the reunion beat.
- **WormholeScene:**
  - visuals: a swirling tunnel and a heart that forms at the end, using time or tweens only;
  - captions: DOM text through the existing UI path;
  - flashes: obey `canFlash()` and the 3-per-second limit, with no saturated red flashes; fade, don't cut;
  - reduced motion: the scene stays still, holds a calm frame, and still shows the caption;
  - lazy-loaded like the other set pieces.
- **Teardown:** follow the scene and ThreeStage rules in CLAUDE.md and .claude/rules/three-render.md; renderer memory goes back to its earlier value.

## Acceptance
- [ ] Tests (fail first):
  - the Director routes `wormhole` to WormholeScene and unknown ids to Big Bang;
  - the scene's shutdown removes listeners, tweens and DOM nodes;
  - if it uses three, its memory returns to the baseline.
- [ ] The playthrough in tools/qa/suites/playthrough.ts still reaches the end. Run it with `corepack pnpm qa play --reduced --local` if a real browser is needed; never `--remote`.
- [ ] `corepack pnpm gate` passes.
