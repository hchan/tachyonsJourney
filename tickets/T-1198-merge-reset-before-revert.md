---
id: T-1198
title: merge.ts: reset tracked files before reverting a new red
kind: fix
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/ci/merge.ts, tools/ci/ci.test.ts]
---
## Goal
From the re-review of T-1197. A NEW red whose base matches last-green skips the forced checkout (about lines 307 and 338). If the check left tracked files changed, git revert refuses and the bad merge stays with exit 10 and frozen instead of being reverted. Run git reset -q --hard HEAD before revertMerge (safe: about line 191 already required a clean tracked tree). Also write HEAD, not pre, into frozen on a failed revert (about line 73) to match land.ts. Test first. Also: before the base check, remove only untracked non-ignored files that the check created (compare git ls-files -o --exclude-standard before and after), never pre-existing ones; test first with a check that creates a file that would fail lint.
