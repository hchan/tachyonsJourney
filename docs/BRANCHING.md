# Branching and merging

Scope: how work moves from a builder's worktree to local `master` and, only on request, to origin. Source: owner rules of 2026-11-30 and [CLAUDE.md](../CLAUDE.md). Status: the guard hooks, settings and the `tools/ci` scripts (T-0007 and later) exist today.

## Model

One ticket, one branch, one worktree, one local commit. Nothing leaves the laptop unless the owner asks for that push.

| Item | Rule |
|---|---|
| Worktree | `.claude/worktrees/tNNNN`, e.g. `t0141` |
| Branch | `t-NNNN`, e.g. `t-0141` (no slug suffix), created from `master` |
| Builder commit | One local commit, subject `T-NNNN: <summary>`, in the builder's own worktree |
| Merge | Main-session only, `git merge --no-ff` into local `master` |
| Merge subject | `Merge <what> (T-NNNN)` |
| Main checkout | Merging and read-only checks only; edits happen in worktrees |
| Scratch | `~/.scratch/`. Never `~/claudetmp/` and never `/tmp` |

## Lifecycle

1. Main-session creates the worktree with `corepack pnpm ci:dispatch <ticket-file>` (worktree `.claude/worktrees/tNNNN`, branch `t-NNNN`, node_modules copy, ticket copied in, one `T-NNNN: ticket` commit). By hand: `git worktree add .claude/worktrees/<slug> -b t-NNNN master`. The node_modules copy is a copy-on-write clone of main's (`cp -cR` on macOS, `cp -R --reflink=auto` on Linux, plain `cp -R` elsewhere). If the clone fails, the partial copy is deleted, a warning is printed and a slow `cp -R` is tried; if that fails too, the error carries the first stderr and the worktree and branch are removed. Worktrees dispatched before T-1321 may still symlink node_modules to main. Ids are assigned when the ticket is written; follow-ups filed as `T-new-*` get their number at landing.
2. The builder confirms `pwd` and `git rev-parse --show-toplevel` are inside the worktree, edits only the ticket's `files:`, runs the checks, commits once.
3. Main-session reviews (see [DISPATCH.md](DISPATCH.md)), then lands with `corepack pnpm ci:land <slug>...` (or `ci:merge <branch> --ticket T-NNNN` for one): `--no-ff` merge, then the post-merge check (see [OPTIMISTIC-CI.md](OPTIMISTIC-CI.md)).
4. Landing sets the ticket to `done`; `corepack pnpm ci:prune --apply` removes clean, merged worktrees and their branches.

Commit message bodies carry `Index:` and `Changelog:` lines when the ticket may not edit `docs/README.md` or `CHANGELOG.md`; main-session applies them at merge. The commit ends with the `Co-Authored-By` trailer.

## What is never done without an owner ask

- `git push`, tag-push, force-push, rebase or any history rewrite.
- Pushing a branch other than `master`.
- Pushing while `master` is red or frozen. Only a green `master` is pushed.
- Editing `legacy/` (denied in settings) or reading `.env*` and `~/.ssh`.

## What enforces it today

| Guard | File | Effect |
|---|---|---|
| Commit hook | none | The old guard-git hook is gone (the owner does not want prompts). The commit-in-worktree rule lives in CLAUDE.md |
| Sleep-loop hook | `.claude/hooks/reject-bare-sleep-loops.mjs` | Blocks bare `until`/`while ... sleep` loops; use `run_in_background` or Monitor |
| Settings: ask | `.claude/settings.json` | `git push*`, `git tag*`, `git reset --hard*`, `git rebase*`, `git branch -D`, forced worktree removal, dependency add/remove, `rm -rf`, edits to settings |
| Settings: deny | `.claude/settings.json` | Any `git push` with `--force` or `-f`; edits to `legacy/`; reading `.env*` and `~/.ssh` |

Also present: the merge script (`tools/ci/merge.ts`), the push-gate (`tools/ci/push-gate.ts`) and the git `pre-push` hook (`.githooks/pre-push`, enabled by `corepack pnpm hooks:install`). See [OPTIMISTIC-CI.md](OPTIMISTIC-CI.md).

## Conflicts and shared files

Two agents never edit one shared file (list in CLAUDE.md): `package.json`, `pnpm-lock.yaml`, `src/story/types.ts`, `src/story/chapters/index.ts`, `src/game/Director.ts`, `CLAUDE.md`, `tickets/README.md`, `public/assets/LICENSES.md`, and the tsconfig, vite and eslint configs. If a merge conflicts, main-session aborts it and returns the ticket to its builder, who resolves the conflict on a fresh branch from `master` (never merging `master` into the old branch; see the CLAUDE.md lessons) and hands it back. Look for leftovers with `git grep -nE '^(<<<<<<<|>>>>>>>) '`.

## Undo

| Situation | Action |
|---|---|
| New red after a merge | The merge script reverts the merge itself (`git revert -m 1`, exit 7); by hand: `git revert -m 1 <merge>`. No history is rewritten |
| Red that was already there | Keep the merge; merging freezes except `fix-red` merges |
| Wrong worktree commit | Tell main-session; never rewrite history yourself |
