---
id: T-1972
title: Let go of the graphics context after checking for WebGL2
kind: bug
status: ready
chapter: all
priority: normal
size: S
model: sonnet
depends: [T-1963]
files: [src/game/webgl2Available.ts, src/game/webgl2Available.test.ts, src/game/scenes/storyStage.ts, src/game/scenes/storyStage.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts, src/game/minigames/string/stringStage.ts, src/game/minigames/string/stringStage.test.ts, src/three/ThreeHost.ts, src/three/ThreeHost.test.ts]
---

## Goal

`storyStage.ts`, `TitleScene.ts` and `stringStage.ts` each make a throwaway canvas and a WebGL2 context to ask whether WebGL2 works, and never release it. Browsers limit how many contexts can be alive at once, and may drop an old one, which could be the game's. Found by reading in the T-1963 review; not reproduced.

## Acceptance

- [ ] One shared helper does the check, releases its context with `WEBGL_lose_context`, and remembers a yes for the rest of the page.
- [ ] The three callers use it. A missing or throwing WebGL2 still falls back to the star field.
- [ ] The software-drawing check in `ThreeHost.ts` releases its context even when `getExtension` or `getParameter` throws.
- [ ] Tests that fail without the change.

## Notes / DO NOT

- DO NOT change `src/game/bootGuard.ts`; it runs once per page.
- DO NOT touch the real renderer's context. Run three-disposal-reviewer.
