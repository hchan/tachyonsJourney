# Branching and merging

Scope: how work moves from a builder's worktree to local `master` and, only on request, to origin. Source: owner rules of 2026-11-30 and [CLAUDE.md](../CLAUDE.md). Status: the guard hooks and settings exist today; every script named here is `(planned)` (T-0007).

## Model

One ticket, one branch, one worktree, one local commit. Nothing leaves the laptop unless the owner asks for that push.

| Item | Rule |
|---|---|
| Worktree | `.claude/worktrees/<slug>` |
| Branch | `t-NNNN-<slug>`, created from `master` |
| Builder commit | One local commit, subject `T-NNNN: <summary>`, in the builder's own worktree |
| Merge | Main-session only, `git merge --no-ff` into local `master` |
| Merge subject | `Merge <what> (T-NNNN)` |
| Main checkout | Merging and read-only checks only; edits happen in worktrees |
| Scratch | The worktree's `.scratch/` (gitignored), or `~/claudetmp/` if it must outlive the worktree. Never `/tmp` |

## Lifecycle

1. Main-session creates the worktree: `git worktree add .claude/worktrees/<slug> -b t-NNNN-<slug> master`.
2. The builder confirms `pwd` and `git rev-parse --show-toplevel` are inside the worktree, edits only the ticket's `files:`, runs the checks, commits once.
3. Main-session reviews (see [DISPATCH.md](DISPATCH.md)), then merges with `--no-ff` and runs the post-merge check (see [OPTIMISTIC-CI.md](OPTIMISTIC-CI.md)).
4. Main-session sets the ticket to `done` and removes the worktree once master is green.

Commit message bodies carry `Index:` and `Changelog:` lines when the ticket may not edit `docs/README.md` or `CHANGELOG.md`; main-session applies them at merge. The commit ends with the `Co-Authored-By` trailer.

## What is never done without an owner ask

- `git push`, tag-push, force-push, rebase or any history rewrite.
- Pushing a branch other than `master`.
- Pushing while `master` is red or frozen. Only a green `master` is pushed.
- Editing `legacy/` (denied in settings) or reading `.env*` and `~/.ssh`.

## What enforces it today

| Guard | File | Effect |
|---|---|---|
| Commit hook | `.claude/hooks/guard-git.mjs` | A `git commit` outside `.claude/worktrees/<slug>` asks the owner first. It only ever asks, never allows |
| Sleep-loop hook | `.claude/hooks/reject-bare-sleep-loops.mjs` | Blocks bare `until`/`while ... sleep` loops; use `run_in_background` or Monitor |
| Settings: ask | `.claude/settings.json` | `git push*`, `git tag*`, `git reset --hard*`, `git rebase*`, `git branch -D`, forced worktree removal, dependency add/remove, `rm -rf`, edits to settings |
| Settings: deny | `.claude/settings.json` | Any `git push` with `--force` or `-f`; edits to `legacy/`; reading `.env*` and `~/.ssh` |

Planned guards (not present yet): a merge script, a push-gate, and a git `pre-push` hook that refuses a commit without a green full-gate record. See [OPTIMISTIC-CI.md](OPTIMISTIC-CI.md).

## Conflicts and shared files

Two agents never edit one shared file (list in CLAUDE.md): `package.json`, `pnpm-lock.yaml`, `src/story/types.ts`, `src/story/chapters/index.ts`, `src/game/Director.ts`, `CLAUDE.md`, `tickets/README.md`, `public/assets/LICENSES.md`, and the tsconfig, vite and eslint configs. If a merge conflicts, main-session aborts it and returns the ticket to its builder, who merges `master` into the branch, resolves the conflict, recommits and hands it back. Look for leftovers with `git grep -nE '^(<<<<<<<|>>>>>>>) '`.

## Undo

| Situation | Action |
|---|---|
| New red after a merge | The merge script resets to the pre-merge commit (planned); by hand: `git revert -m 1 <merge>` |
| Red that was already there | Keep the merge; merging freezes except `fix-red` merges |
| Wrong worktree commit | Tell main-session; never rewrite history yourself |
