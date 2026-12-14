---
id: T-0335
title: "land.ts: a failed checkout or spawn during bisect is an error, not red"
kind: bug
status: done
chapter: none
parent: T-0317
size: S
model: sonnet
depends: []
files: [tools/ci/land.ts, tools/ci/land.test.ts, tickets/done/T-0335-land-bisect-error.md]
---
## Goal
`land.test.ts` "CHANGELOG revert conflict" failed under load in three builders' gates (T-0274, T-0066, T-0154) with "master was already red", and passes alone. The test does not share `.git/ci` state with a real landing. The likely cause is that `land.ts:102` ignores a failed `git checkout` during bisect (the folder stays on the bad merge), and `land.ts:35` turns a failed spawn (status `null`, `r.error`, a signal) into exit 1, which reads as red. Make `red()` return an error when the checkout fails, have `run()` report `r.error` or a `null` status separately from a non-zero exit, and have `bisect` return `'error'` in both cases: nothing frozen, nothing reverted, and "bisect failed" printed. In the test, strip `GIT_*`, `CI_LOCK_HELD` and `CI_MAIN_BRANCH` from the inherited `ENV`, and add `r.stderr` to assertion messages.

## Acceptance
- [ ] A test whose check command is `kill -9 $$` gives "bisect failed" and no `frozen` file.
- [ ] A test with `GIT_DIR` set in the parent env still passes.
- [ ] All existing land tests pass; `corepack pnpm gate` passes.
