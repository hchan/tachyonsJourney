# Pushing master

The owner runs `corepack pnpm push:main` from their own terminal. Builders and agents never run it for real; tests use a temp bare repo and a fake gate command.

`push:main` is `tools/ci/push-master.ts`. It does one plain `git push origin master` and nothing else: never forced, never tags, never other branches.

## What it checks, in order

1. The arguments are empty or `--dry-run`.
2. The current branch is `master` and the working tree is clean (untracked files are ignored).
3. `<git-common-dir>/ci/frozen` does not exist.
4. `git fetch origin master` works and `origin/master` is an ancestor of `HEAD` (fast-forward only).
5. A green record `<git-common-dir>/ci/green-<sha>` exists for the exact `HEAD`. If it does not, the script runs `node tools/ci/push-gate.ts` (full gate on a clean clone, which writes the record) and checks again.
6. It takes the lock file `<git-common-dir>/ci/push-master.lock`, pushes, and removes the lock.

The `.githooks/pre-push` hook is untouched. If the push is rejected, the hook output is printed and the script exits 6. It does not bypass, remove or edit any hook.

## `--dry-run`

Runs checks 1 to 4, then prints whether it would run the gate and the push. It runs no gate, takes no lock and pushes nothing.

## Exit codes

| Code | Meaning                                                           |
| ---- | ----------------------------------------------------------------- |
| 0    | Pushed (or dry-run checks passed)                                 |
| 2    | Bad usage, not on master, dirty tree, or git/fetch error          |
| 3    | No green gate record for this exact sha after running the gate    |
| 4    | `origin/master` is not an ancestor of `HEAD` (not a fast-forward) |
| 5    | The lock file exists; remove it only if no push is running        |
| 6    | The push was rejected or failed (hook output printed above)       |
| 9    | Master is frozen (red)                                            |

## Tests

`tools/ci/push-master.test.ts` (run by `node --test` through `corepack pnpm test`) covers each exit code with a temp bare repo. `CI_PUSH_MASTER_GATE_CMD` overrides the gate command for tests only.
