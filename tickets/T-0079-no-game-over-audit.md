---
id: T-0079
title: No-game-over audit: a test that proves every path ends forward, plus a doc
kind: task
status: review
chapter: all
parent: T-0070
size: S
model: sonnet
depends: [T-0072]
files: [src/game/noGameOver.test.ts, docs/NO-GAME-OVER.md]
---
## Goal
CLAUDE.md promises "nobody can lose for good". Turn that promise into one test file that fails if any later change breaks it, and record the rules in a doc. Audit only: do not fix code here; each finding becomes a `T-new` follow-up.

`src/game/noGameOver.test.ts`:
1. **Type level:** `MiniGameResult['outcome']` is exactly `'won' | 'skipped'` (`expectTypeOf`).
2. **Contract:** the mini-game flow from `MiniGameScene.ts` never reports on a fail, offers a skip after 2 fails (`skipOffered` from `core/contracts`), and finishes exactly once.
3. **Whole game, worst child:** a Director over the real `CHAPTERS` with a fake runner where every mini-game fails twice then skips, and every other step calls `onDone`, reaches the Ending scene with no thrown error, and no step is started more than a bounded number of times (no loops).
4. **Leaving is safe:** at a random step (seeded), `exitToTitle()` then `begin()` restarts that same step; `eraseSave()` then `newGame()` starts chapter 1 step 0.
5. **Storage failure:** a storage whose `setItem` throws still lets the whole walk of (3) reach the ending.
6. **Text scan:** no file under `src/` (excluding tests) contains, case-insensitive, `game over`, `you lose`, `you lost`, `try again later`, or an `outcome: 'lost'`. Read files with `node:fs` from the test.

`docs/NO-GAME-OVER.md`: the rules (retry, hint, skip after 2 fails, Menu always available, exit keeps your place, erase asks first and keeps settings, storage failure never blocks), and which test covers each; mark anything not yet covered `(planned)`.

## Acceptance
- [ ] `corepack pnpm test -- src/game/noGameOver.test.ts` exit 0 on master after T-0072.
- [ ] Shown to fail without the change it guards: temporarily make the fake mini-game never skip (or add `'lost'` to a scratch copy) and record in the report that the test goes red; do not commit that edit.
- [ ] Each gap found is filed as `tickets/T-new-<slug>.md` (status draft).
- [ ] `corepack pnpm lint`, `typecheck` exit 0.

## Notes / DO NOT
- Hints: the contract has no hint field yet. Note it in the doc as `(planned)` and file a `T-new` if the owner's "retry, hint, or skip" needs one; do not edit `types.ts` here.
- Mini-game kits T-0047..T-0053 are not built yet; the test covers whatever `miniGameScenes` exist via the contract, so new kits are covered when they register.
