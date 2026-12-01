---
id: T-0310
title: merge.ts --ticket hardening from code review
kind: ci
status: ready
chapter: none
parent: T-0190
size: M
model: sonnet
depends: []
files: [tools/ci/merge.ts, tools/ci/merge-ticket.test.ts]
---
## Goal
Fix the problems the code review of T-0190 found in merge.ts.

## Acceptance
- [ ] **A cleared revert no longer blocks the ticket.** `pendingRevert` treats a revert as cleared when a later commit reverts it. Search for "This reverts commit <sha>" with fixed strings, and match a `Reapply "..."` or a `Revert "Revert ..."` subject. Test the whole sequence: merge, auto-revert, revert the revert, then merge again succeeds.
- [ ] **Revert detection does not depend on the subject prefix.** It matches any revert subject that ends in `(T-NNNN)"`. The existing subjects on master have no `Merge ` prefix.
- [ ] **A throw inside `landTicket` cleans up.** If `landTicket` throws, for example on bad front matter, merge.ts runs `git merge --abort` and exits 2. A test covers a ticket file that has no `status:` field.
- [ ] **Merges are stable under any conflict style.** Merges run with `-c merge.conflictStyle=merge`. A run where MERGE_HEAD is missing after the merge (the branch was already merged) refuses with exit 2.
- [ ] **The branch argument cannot be read as a git option.** It must resolve with `git rev-parse --verify --quiet refs/heads/<b>^{commit}`, so values like `-Xours` are refused.
- [ ] **Tests do not inherit the caller's git state.**
  - They delete GIT_DIR, GIT_WORK_TREE, GIT_INDEX_FILE and CI_MAIN_BRANCH from the env.
  - They pass `-c commit.gpgsign=false`.
  - They use a mkdtemp directory under ~/.scratch and remove it in after().
- [ ] **Log names cannot collide.** Log file names include process.pid.
- [ ] **The CHANGELOG line follows the documented format.** The line merge.ts writes matches the header in CHANGELOG.md. Either use `changelogLine` from ticketfiles.ts, or delete it and change the header to the format actually used, `- <what> (T-NNNN)`. Prefer the second, because the existing lines use it.
- [ ] gate green.
