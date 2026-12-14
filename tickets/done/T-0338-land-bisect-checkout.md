---
id: T-0338
title: "land.ts: bisect checkout must not fail intermittently"
kind: bug
status: done
chapter: none
parent: T-0336
size: S
model: sonnet
depends: [T-0336]
files: [tools/ci/land.ts, tools/ci/land.test.ts, tickets/done/T-0338-land-bisect-checkout.md]
---
## Goal
`land.test.ts` "CHANGELOG revert conflict" still fails now and then, now with `bisect error: checkout <sha> failed` (land.ts:111). It failed twice in a row while landing T-0329, whose merge changed only tools/qa/run.ts. The outer landing then wrongly reverted T-0329. git's stderr from that checkout is dropped. Likely causes: an untracked or changed file left by the previous check in the bisect worktree, or a `.git/index.lock` / `gc --auto` race right after the test's burst of commits.
- Include git's stderr in the BisectError message.
- Use `checkout -q -f --detach` and `git clean -fdq` (keeping the node_modules symlink, `-e node_modules`) between bisect steps, so a check's leftovers cannot block the next checkout.
- Run the bisect git calls with `-c gc.auto=0 -c maintenance.auto=false`, and do the same for the test's temp repos.
- If stderr shows `index.lock`, retry once after a short wait.
Find the real cause if you can (run the test in a loop, under load, maybe 20 times; the laptop is on low battery, so stop at the first failure) and say what it was.

## Acceptance
- [ ] A test where the check command leaves an untracked file that the next commit tracks still bisects correctly (fails before the fix).
- [ ] The BisectError message includes git's stderr.
- [ ] All land tests pass; `corepack pnpm gate` passes.
