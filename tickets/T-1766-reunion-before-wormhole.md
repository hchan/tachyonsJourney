---
id: T-1766
title: Play the wormhole and heart after the reunion
kind: content
status: ready
chapter: ch12-you-found-me
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch12-you-found-me.ts, src/story/chapters/ch09-ch12-outro.test.ts, tools/qa/suites/perf.ts, docs/PERFORMANCE.md, docs/story/CHAPTERS.md]
---
## Goal
The heart plays before Tachyon and Tera meet, and "Is that a black hole?" comes after the player has flown through the wormhole. The story spec (root README, end of the story) has the other order: they meet, she shows the doorway, they go in, the heart appears.

- In ch12's `steps`, put `{ kind: 'story', beatId: 'ch12.reunion' }` before the `wormhole` set piece. New order: string game, reunion, wormhole, facts. No wording changes.
- `ch09-ch12-outro.test.ts`: expect game, then reunion, then wormhole.
- `tools/qa/suites/perf.ts` and `docs/PERFORMANCE.md`: the wormhole's step index is now 6.
- `docs/story/CHAPTERS.md`: the ch12 row says the reunion, then the wormhole set piece.

Known and accepted: a save made exactly on the old reunion step resumes at the wormhole and misses the reunion once; chapter select replays it. Do not add a save migration.

## Acceptance
- Fails first: the outro test with the new order.
- `tools/qa/perf.test.ts` still finds the wormhole at the seeded step.
- Gate green, including build.
