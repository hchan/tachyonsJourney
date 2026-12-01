---
paths:
  - "src/core/**"
  - "src/story/**"
---
# Pure modules
- No imports from `phaser`, `three`, `src/game`, `src/three`, or DOM globals (`window`, `document`, `localStorage`). ESLint and dependency-cruiser enforce this; never loosen them.
- Pass in randomness and time as arguments (a seeded RNG, a tick count) so tests repeat exactly.
- Story is typed data with no logic beyond small pure helpers. Shared types live only in `src/story/types.ts` (a shared file).
- Every exported function has a Vitest test that runs in Node.
