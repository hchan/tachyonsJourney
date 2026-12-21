---
id: T-1711
title: Safe storage keeps values it read before storage failed
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/core/safeStorage.ts, src/core/safeStorage.test.ts]
---
## Goal
`getItem` in `src/core/safeStorage.ts` (about lines 19-28) does not copy a successful real read into the in-memory fallback. If storage fails later in the session, a key that was only read (never written) goes back to `null`. Example: `loadFeedback` (`src/core/feedback.ts:27`) then returns `[]`, the next append saves only the new entry, and the player's earlier notes are lost from export. The same applies to the unreadable-save backup key.
Copy each successful real read into the memory store, the way writes already are (T-1085 chose write-mirroring; this extends it). Keep the rule that once storage fails it is never called again.

## Acceptance
- [ ] Fails first: with the test file's `flaky('getItem')` helper, put `'fb' = 'old'` in the real map, read `'fb'` through safe storage, break storage, then `getItem('fb')` is `'old'` (today `null`).
- [ ] A second case does the same with a `setItem` (quota) failure.
- [ ] Existing safeStorage tests still pass, including "never called again after failure".
- [ ] `corepack pnpm test`, typecheck, lint, depcruise pass.

## Notes / DO NOT
- Only the two files above. No change to feedback.ts or save.ts.
