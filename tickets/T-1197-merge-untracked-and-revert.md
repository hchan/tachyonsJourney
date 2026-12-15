---
id: T-1197
title: merge.ts: never delete untracked files, check the revert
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
From the review of T-1188. (1) The clean-tree check uses --untracked-files=no, then forceTo runs git clean -fdq in the main checkout (about lines 176 and 297-300), which deletes untracked, non-ignored files such as an uncommitted new ticket. Refuse to start on untracked files, or never run git clean in the main checkout; test first with an untracked file that must survive a red check. (2) The git revert result at about line 324 (and 265) is never checked; if it refuses, the script still exits 7 with the bad merge kept and master not frozen. On failure write frozen and return 10, or run forceTo first; test first. (3) Say in the exit-code comment that exit 10 leaves the merge on master and the next ci:merge baseline will freeze. (4) A spawn error (r.error) must not be reported as KILLED unknown signal.
