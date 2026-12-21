---
id: T-1716
title: Mini-game lines stay out of the startup story chunk
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: XS
model: sonnet
depends: []
files: [vite.config.ts]
---
## Goal
T-1712 moved mini-game sentences into `src/story/miniGameLines.ts`. The `story` manual chunk in `vite.config.ts` takes everything under `src/story/` except `glossary`, `discoveries` and `cosmicCalendar` (T-0612), so these lines now load at startup and the story chunk is 20.77 kB gzip against its 19.97 kB budget (`tools/ci/size-check.ts`). The full gate is red and master cannot be pushed.
Mini-game lines are only used by lazy mini-game scenes (`src/game/minigames/**`). Add `miniGameLines` to the exclusion in the `story` chunk test, with a `T-1716` note on the comment above it, so they go into the lazy mini-game chunks.

## Acceptance
- [ ] Fails first: `corepack pnpm build && corepack pnpm size` reports `OVER story` before the change; after it, no budget is exceeded. Report the story gzip size before and after.
- [ ] Do not change any budget in `tools/ci/size-check.ts`.
- [ ] `corepack pnpm test`, typecheck, lint, depcruise pass.

## Notes / DO NOT
- Only `vite.config.ts`. If a test pins the regex, STOP and report.
- T-1713 (in flight) adds more lines to `miniGameLines.ts`; this fix covers them too.
