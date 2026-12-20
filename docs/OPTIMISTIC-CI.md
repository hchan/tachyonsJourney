# Optimistic CI

Scope: the merge-first, gate-later flow for a sole developer. Source: owner preference, 2026-11-30, and [CLAUDE.md](../CLAUDE.md). Status: the guard hooks, settings and the T-0007 scripts (`tools/ci`, `.githooks/pre-push`) exist. The CI workflow (`.github/workflows/ci.yml`, T-0009) exists; the manual Pages deploy workflow (`.github/workflows/pages.yml`, T-0010) exists; the GitHub hygiene files (`.github/dependabot.yml`, `.github/pull_request_template.md`, `.github/workflows/docs-links.yml`, T-0011) exist.

## Idea

Merge first, gate afterwards, for velocity. A red local `master` is cheap because nothing is pushed until a full gate has passed on a clean copy of it.

## Flow

1. The builder commits in its worktree and runs the cheap check: `corepack pnpm check:post-merge`. If the diff touches a risky path it runs the full gate, `corepack pnpm gate`, instead.
2. Once `ci:land` holds the lock (step 3), and before its first merge, it scans the main checkout's `node_modules`. A link that points into `.claude/worktrees/<slug>` (an old worktree that symlinks to main) or a scan error stops the landing: exit 1, nothing merged, no check run, `last-green` untouched. It prints the repair hint: run `corepack pnpm install --frozen-lockfile` in the main checkout, and give old worktrees their own `node_modules` copy.
3. Main-session lands with `corepack pnpm ci:land <slug>...`. It takes the lock once for the batch and runs the merge script for each slug (`merge.ts <branch> --ticket T-NNNN --no-check`): `--no-ff` merge, conflict-marker scan, refuse a diff that deletes tests (unless `--allow-test-deletion`). In each merge commit the ticket is set to `done` and moved to `tickets/done/`. Then `land.ts` runs one check for the whole batch (the full gate when `risk.ts` says so). A single `corepack pnpm ci:merge <branch> --ticket T-NNNN` (without `--no-check`) merges one branch and checks it straight away.
4. Result:
   - New red: for `ci:merge`, the merge is reverted with `git revert -m 1` (no reset, no history rewrite). For `ci:land`, the batch's merges are bisected in a detached scratch worktree and the first bad merge is reverted, then the check runs again; a still-red recheck bisects again, up to `CI_MAX_REVERTS` reverts (default 3). Still red after that, `land.ts` writes `frozen` and merging is FROZEN. The reverted ticket returns to its builder.
   - Red that was already there: the merge stays and merging FREEZES, except `fix-red` merges.
   - `ci:land` freeze rule: `land.ts` writes `frozen` whenever a batch ends red, whatever the cause (base already red, a flaky red that does not reproduce, a bisect error, a check killed by a signal, or still red after the reverts), not only when the base was already red. Clear it by landing a `fix-red` merge (`ci:merge <branch> --fix-red`); a green check removes it.
   - Green: continue.
5. Local `master` stays unpushed.
6. Only when the owner asks, the push-gate (`corepack pnpm ci:push-gate`) runs the full gate on a clean copy of `master`, refuses a red, then runs `git push`.
7. A git `pre-push` hook (`.githooks`; enable with `corepack pnpm hooks:install`) refuses any commit without a green full-gate record.
8. GitHub Actions runs the same gate (`ci.yml`); the Pages deploy (`pages.yml`, manual dispatch only) runs only from origin.

Rule: while the full gate's median stays under 45 s, run the full gate after every merge. Switch to the cheap check for non-risky merges only past 45 s.

## Risky paths

A diff touching any of these gets the full gate before merge:

`package.json`, the lockfile, `tsconfig*`, vite, vitest, eslint and depcruise config, `src/core/save`, `src/story/types`, `src/story/chapters/index.ts`, `src/core/contracts`, `src/game/Director.ts`, `public/assets/LICENSES.md`, `CLAUDE.md`, `tickets/README.md`, `index.html`, `src/main.ts`, `tools/ci`, `.githooks`, `.github`, `.claude`.

## What exists today

| Piece                                                                                   | State                                                                                                                                                                                                                                 |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| guard-git hook (removed; the owner does not want prompts)                               | gone                                                                                                                                                                                                                                  |
| `.claude/hooks/reject-bare-sleep-loops.mjs`                                             | exists                                                                                                                                                                                                                                |
| `.claude/settings.json` (ask on push and tag, deny force-push)                          | exists                                                                                                                                                                                                                                |
| `check:post-merge`, `gate`                                                              | exists                                                                                                                                                                                                                                |
| `tools/ci` (check, merge, land, dispatch, prune, push-gate, risk), `.githooks/pre-push` | exists. Exit codes: 0 ok, 1 red, 2 precondition or conflict, 3 conflict markers, 4 deletes tests, 5 lock busy, 6 ticket merge reverted (refused), 7 new red (auto-reverted), 9 frozen or already red, 10 error not a red (merge kept) |
| GitHub Actions gate (`ci.yml`)                                                          | exists, T-0009                                                                                                                                                                                                                        |
| Pages deploy (`pages.yml`, manual)                                                      | exists, T-0010. Owner step: switch Settings > Pages > Source from the old `gh-pages` branch to GitHub Actions (the old branch stays as an archive). GitHub hygiene files also exist (T-0011)                                          |

## Ten solo rules for a red master

| #   | Rule                                                                                |
| --- | ----------------------------------------------------------------------------------- |
| 1   | One fixer builder per red                                                           |
| 2   | Revert after 60 minutes or 2 tries                                                  |
| 3   | A flaky test: rerun once, then skip it with a `// FLAKY T-NNNN` marker and a ticket |
| 4   | At most 3 builders while red                                                        |
| 5   | Merges are serial (the merge script's lock)                                         |
| 6   | Never push while frozen or red                                                      |
| 7   | While frozen, only `fix-red` merges                                                 |
| 8   | A new red is reverted at once, not debugged on master                               |
| 9   | A red that was already there is not blamed on the next merge                        |
| 10  | The ticket stays open until `master` is green again                                 |

## Stale "(planned)" lines after a batch

`check:post-merge` does not run `docs:planned` (only `gate` does). `ci:land` runs its checks with `CI_SKIP_DOCS_PLANNED=1`, which makes `docs-planned.ts` exit 0, so even a full-risk gate never goes red (and is never bisected) over a stale line. After a green check, `ci:land` runs the scan once against the landed tree (`tools/ci/docs-planned.ts`, which also takes `--root <dir>`; a missing value exits 2). Stale lines for tickets this batch landed (and did not revert) print as `docs-planned: <file>:<line> (planned) but T-NNNN is done`; the batch then exits 1. Stale lines for other tickets print as `docs-planned: warn: ...` and do not fail the batch. A scan that throws (an unreadable or dangling `.md`) prints `docs-planned: scan error: <message>` and exits 1. After either exit 1, `last-green` stays where it was until the next green batch. Nothing is reverted: the stale line can come from a different ticket than the one marked done, so a bisect would blame the wrong merge. Fix the doc line and re-run the check. A repo with no `docs/` or `tickets/` folder counts as nothing stale.

## Numbers to watch

| Number                      | Meaning                          | Action                                                    |
| --------------------------- | -------------------------------- | --------------------------------------------------------- |
| Undo rate                   | new-red merges / merges per week | Over 20% means builders skip the check: tighten the brief |
| Red-master minutes per week | time `master` was red            | Rising: fewer parallel builders                           |
| Median full-gate time       | full gate wall time              | Over 45 s: allow the cheap check for non-risky merges     |

## Features to adopt only when a trigger fires

| Feature                          | Trigger                                   |
| -------------------------------- | ----------------------------------------- |
| Merge queue                      | More than 4 builders finishing together   |
| Cheap check for non-risky merges | Gate median over 45 s                     |
| Nightly e2e                      | Smoke suite over 3 minutes                |
| File claims                      | Same-file conflicts more than once a week |

None of these is built; do not add machinery before its trigger fires. (The red-main bisect is built: `land.ts` bisects a red batch, see Flow step 4.)

## Exit codes in detail

`merge.ts` (the header of `tools/ci/merge.ts` is the source):

- 6: the ticket's merge was already reverted and the revert not yet undone. Refused, nothing changed; it prints the `git revert <revert-sha>` to run first.
- 10: an error, not a red. A check was killed by a signal or could not run, a checkout failed, or the revert itself failed. The merge is kept on master and nothing is reverted; a failed revert also writes `frozen`. The next `ci:merge` baseline check runs on the kept merge and freezes if master is red.

`land.ts`: 0 green and every ticket merged; 1 red, a ticket was not merged, a `node_modules` link into `.claude/worktrees/<slug>` (or a scan error) before any merge, or a stale `(planned)` line; 2 usage, not on `master`, or an invalid `CI_MAX_REVERTS`; 5 another merge holds the lock. A slug whose `merge.ts` exits non-zero prints `T-NNNN skipped: merge.ts exit N` and the batch goes on.

`CI_MAX_REVERTS`: the most merges one `ci:land` batch reverts (default 3). It must be a positive integer, else `land.ts` exits 2 before touching anything. When the check is still red after that many reverts, `land.ts` writes `.git/ci/frozen` and prints `merging is FROZEN`.

## Script reference (tools/ci, selected)

| Script              | Command                                                                        | Purpose                                                                                                                                                                                                                                                            | Test                                                                                          |
| ------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `land.ts`           | `corepack pnpm ci:land <slug>...`                                              | Lands builder worktrees on local `master` with `merge.ts --no-check`, checks once, bisects and reverts the first bad merge on red (up to `CI_MAX_REVERTS`). Refuses a bad `node_modules` link first. Exits as listed above                                         | `land.test.ts`                                                                                |
| `merge.ts`          | `corepack pnpm ci:merge <branch> [--ticket T-NNNN] [--no-check] [--subject "Merge x (T-NNNN)"] [--fix-red] [--allow-test-deletion]` | Merges one branch into `master` and checks it; exit codes are listed above                                                                                                                                                                                         | `merge-ticket.test.ts`                                                                        |
| `dispatch.ts`       | `corepack pnpm ci:dispatch [--reuse-id] <ticket-file>...`                      | Sets up a builder worktree and branch per ticket and commits the ticket. Each worktree gets its own `node_modules` copy, never a symlink. Exit 0 ready, 1 refused or failed                                                                                        | `dispatch.test.ts`                                                                            |
| `prune.ts`          | `corepack pnpm ci:prune [--apply] [--main <branch>]`                           | Lists clean, merged worktrees; `--apply` removes them and their branches, never forced. `--main` names the branch to compare against (default `master`). Exit 0 ok, 1 a removal failed, 2 bad `--main` or git error                                                                                                                                                                             | `prune.test.ts`                                                                               |
| `gate-remote.ts`    | `corepack pnpm gate:remote [--pc\|--local\|--auto] [--setup-node] [--dry-run]` | Runs the gate on the PC or locally. `--auto` (default) picks the PC when the 1-minute load is above 20 and falls back to local when the PC is unreachable, busy or in quiet hours. Exits with the gate's code; 2 is usage; output is redacted                      | `gate-remote.test.ts`                                                                         |
| `no-network.ts`     | `corepack pnpm scan` (first step); also the last gate step, after build        | Fails on network API names and external URLs in `src/` and `index.html`, and on external URLs in `dist/`. Exit 0 clean, 1 findings                                                                                                                                 | `no-network.test.ts`                                                                          |
| `glb-fixtures.ts`   | none (imported by tests)                                                       | Builds small GLB files in memory for tests; nothing is written to disk                                                                                                                                                                                             | none of its own; used by `glb-budget.test.ts`, `asset-manifest.test.ts`, `art-import.test.ts` |
| `glb-read.ts`       | none (imported by `glb-budget.ts`, `asset-manifest.ts`)                        | Minimal Node GLB reader: parses the container and counts triangles                                                                                                                                                                                                 | none of its own; covered by `glb-budget.test.ts`, `asset-manifest.test.ts`                    |
| `ticketfiles.ts`    | none (imported by the ticket scripts)                                          | Parses ticket front matter (`files`, `depends`, `priority`, body) and sets a field such as `status`                                                                                                                                                                | `ticketfiles.test.ts`                                                                         |
| `release-todo.ts`   | `node tools/ci/release-todo.ts [distDir]`                                      | Deploy check: the build folder must not contain the text `TODO(owner)`. Exit 0 clean, 1 found, 2 folder missing                                                                                                                                                    | `release-todo.test.ts`                                                                        |
| `dist-refs.ts`      | `node tools/ci/dist-refs.ts [distDir] [base]`                                  | Static check of every `*.html` under `dist` (default `dist/`, base default `/`): each `src`, `href` and `srcset` link must resolve inside the base and name a file that exists in `dist`; external URLs are problems. Exit 0 ok, 1 problems, 2 no dist or bad base | `dist-refs.test.ts`                                                                           |
| `asset-manifest.ts` | `node tools/ci/asset-manifest.ts [--check] [publicDir]`                        | Writes `src/three/assets/modelManifest.ts` from the `.glb` files under `assets/models`; `--check` reports drift. Exit 0 ok, 1 drift or bad chapter id, 2 not a GLB                                                                                                 | `asset-manifest.test.ts`                                                                      |

## Related

[BRANCHING.md](BRANCHING.md), [DISPATCH.md](DISPATCH.md), [DEFINITION-OF-DONE.md](DEFINITION-OF-DONE.md).
