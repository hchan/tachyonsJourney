---
id: T-0382
title: GPU-lane review fixes (fd leak, lock path, run timeout, busy text)
kind: code
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0378, T-0379, T-0380]
files:
  - tools/gpu/runner.ts
  - tools/ci/gpu-runner.test.ts
  - tools/qa/remote-chrome.ts
  - tools/qa/remote-chrome.test.ts
  - tools/gpu/pc-lock.ts
  - tools/ci/gpu-lock.test.ts
---

## Goal

Fix the code review findings on the GPU-lane change (T-0378 to T-0380):

1. **The art job's lock fds leak to its children** (`tools/gpu/runner.ts`, the pueue argv). `flock` without `-o` passes its lock fd to the command it runs, so a background process the job leaves behind keeps the lane locked. Use `flock -o` for both the per-id lock and the lane lock.
2. **The art lane lock path is relative** (`.tj-gpu-lane.lock`), so it only works while pueue's working directory is `~`. QA locks `$HOME/.tj-gpu-lane.lock` (`tools/gpu/pc-lock.ts`). Make the art job lock exactly `$HOME/.tj-gpu-lane.lock` on the PC, without hard-coding a home path in the repo (for example `sh -c` that expands `"$HOME"`, with all quoting kept safe). Export one shared constant or helper, so both sides name the lane the same way.
3. **Time spent waiting for the lane counts against the art job's run timeout** (`runner.ts`, `waitForExit` / `runMs`). Make sure waiting behind a QA hold (up to QA's `MAX_HOLD_S`) can't make a healthy job time out. Either add that maximum wait to the deadline, or start the deadline from a marker written once the lock is held. Pick the simpler option.
4. **The QA hold process inherits fd 9** (`tools/qa/remote-chrome.ts`, the background `timeout "$MAX_HOLD_S" cat` line). Add `9>&-` there, as on the Chrome and http.server lines.
5. **The busy text prints the raw match** (`load 28.0 > 20`) in `tools/gpu/pc-lock.ts`. Print the parsed number instead (`load 28 > 20`, or one decimal place only when it isn't a whole number). Update the tests that expect the old text.
6. **A stale comment** in `tools/gpu/pc-lock.ts` ("Their floor") still refers to tamingTheElements. Reword it to describe the current rule.

Do not connect to the PC. No host, IP or user in any file.

## Acceptance

- The tests assert: `-o` on both flock calls, the art and QA sides use the same lane path (one shared constant), `9>&-` on the hold line, the run deadline covers the lane wait, and the busy text format.
- Each new assertion fails against the current master code.
- `corepack pnpm gate` exits 0.
