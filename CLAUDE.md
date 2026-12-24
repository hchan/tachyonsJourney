# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Tachyon's Journey: an educational game for ages 9-13 about the history of the universe, told in 12 chapters (all 12 chapters are approved by the owner: chapter 10 on 2026-12-17, the other 11 on 2026-12-19). Each chapter has a Mission and a mini-game; the story spec is [README.md](README.md). It is being rewritten in Phaser 4 + TypeScript + Vite + Vitest, with three.js drawing on a second canvas behind a transparent Phaser canvas. Web first.

**This is a desktop browser game, not a phone game (owner, 2026-12-17 and 2026-12-24).** No phone or portrait work, no phone testing, and no download size limits (`corepack pnpm size` only reports). Small windows matter only because browser zoom and large text make them.

The libGDX/Java prototype is in `legacy/` (tag `legacy-libgdx-1.0`, notes in [legacy/BUILDING.md](legacy/BUILDING.md)). Reference only: never edit, build or "fix" it.

## Commands

Use `corepack pnpm`; `pnpm` may not be on PATH. `package.json` is the source of truth.

- `corepack pnpm install --frozen-lockfile`, `dev`, `build`, `preview`
- `corepack pnpm test`: Vitest, then `node --test` on `tools/ci/*.test.ts`. One file: `corepack pnpm exec vitest run <file>`.
- `corepack pnpm typecheck`, `lint`, `depcruise`
- `corepack pnpm check:post-merge`: typecheck, lint, test. Run after every local merge.
- `corepack pnpm gate`: typecheck, lint, depcruise, test, build. Must pass before any push.
- `corepack pnpm ci:land <slug>...`: the landing path. Merges each builder worktree `.claude/worktrees/<slug>` into local `master` (via `merge.ts --ticket`), checks once, and on red bisects and reverts only the first bad merge. Run from the main checkout, on a clean `master`.
- `corepack pnpm ci:prune`: dry run listing clean, merged worktrees; `ci:prune --apply` removes them and their branches (never forced).
- `corepack pnpm ci:dispatch <ticket-file>...`: sets up a builder worktree per ticket (branch `t-NNNN`, node_modules copy (clone), ticket copied in, pc-secrets scan, one `T-NNNN: ticket` commit). Run from the main checkout on a clean `master`; `--reuse-id` allows a reserved, unused id.
- `corepack pnpm tickets:ready` lists ready, file-disjoint tickets that can be dispatched together; `tickets:lint` reports problem tickets. Both are read-only.
- `corepack pnpm ci:check`, `ci:merge`, `ci:push-gate`, `ci:risk`: other scripts in `tools/ci/`. `hooks:install` sets `core.hooksPath` to `.githooks` (pre-push).

## Architecture

- `src/core`: pure TypeScript (state, rules, maths). No `phaser`, `three` or DOM imports.
- `src/story`: the story as typed TS data (`types.ts`, `chapters/chNN-*.ts`, registry in `chapters/index.ts`). Pure, same rule.
- `src/game`: Phaser scenes. `Director.ts` runs the flow (story beats, mini-game, next chapter) and is the only code that starts or stops chapter scenes.
- `src/game/minigames`: each mini-game is a `MiniGameScene` that reports through the shared contract, never by calling the Director.
- `src/three`: `ThreeHost` owns the single `WebGLRenderer` and the back canvas; `ThreeStage` is one scene's 3D content.
- Lint and dependency-cruiser enforce these boundaries. Never weaken them to get green; move the code.
- Motion uses time or tweens, never per-frame increments (a legacy bug).

## Teardown and disposal (always)

- Every scene removes its listeners, timers, tweens and DOM nodes on `shutdown`.
- Every `ThreeStage` disposes its geometries, materials, textures and render targets on scene shutdown. Only `ThreeHost` creates or disposes the renderer.
- Leaving a chapter must bring `renderer.info.memory` back to its earlier value. Tests assert this.
- Run `three-disposal-reviewer` on any `src/three` or mini-game change. Rules: `.claude/rules/three-render.md`.

## Chapter registry

- One file per chapter: `src/story/chapters/chNN-<slug>.ts` exporting one typed `Chapter`. Ids are stable; display numbers come from list order. All 12 chapters are approved by the owner (chapter 10 on 2026-12-17, the rest on 2026-12-19).
- `chapters/index.ts` is a shared file (see below).
- Story text, science facts and mini-game ids live in data, not in scene code.

## Kids, safety and accessibility

- Nobody can lose for good: no game over. A failed mini-game offers retry, a hint, or skip.
- No analytics, trackers, accounts or runtime network calls.
- Readable text is DOM text (screen readers, zoom), not canvas text.
- Respect `prefers-reduced-motion` and the in-game setting. Flashes (the Big Bang especially) stay at or under 3 per second, no large saturated red flashes; fade instead of cutting.
- Every science fact carries a tag: `established`, `best-idea` or `what-if` (`.claude/rules/content-science.md`). Run `science-fact-checker` on story changes.

## Assets

Every file under `public/assets/` needs a row in `public/assets/LICENSES.md` (source, author, licence, URL or "made in repo by <tool>"). A file without a row is not merged. The music track and the Stoney Billy font (UNKNOWN licences) were removed from `public/assets/` by T-0092 and remain only in `legacy/` and git history; they must not come back without a cleared licence. Art will be AI-generated in 3D on the owner's PC (RTX 4060) later; never put its host, IP, user, key or tokens in this repo.

## Tickets

All work is a file in `tickets/`, finished ones (`done`, `dropped`) in `tickets/done/` (schema in [tickets/README.md](tickets/README.md)): code, cleanup, gates, tests, CI, process, docs and art. One ticket per builder.

## Working rules (owner, 2026-11-30)

- **Optimistic CI is the owner's preference:** merge first, gate afterwards. Builders commit in their own worktree under `.claude/worktrees/<slug>`; main-session lands them with `ci:land <slug>...` (`--no-ff` merges into local `master`, subject `Merge <what> (T-NNNN)`, then one `check:post-merge`). Builders never edit a ticket's status or `CHANGELOG.md`: landing sets the ticket to done, appends the changelog line and numbers any `T-new-*` follow-up tickets. A new red is reverted at once (`git revert -m 1 <merge>`) and the ticket reopens. Look for conflict markers with `git grep -nE '^(<<<<<<<|>>>>>>>) '`.
- **Never push, tag-push, force-push or rewrite history** unless the owner asks for that push in this conversation. Only a green `master` is ever pushed.
- Opus plans, Sonnet builds. One narrow task per agent (about 12 files, 20 tool calls). Never two agents on one shared file: `package.json`, `pnpm-lock.yaml`, `src/story/types.ts`, `src/story/chapters/index.ts`, `src/game/Director.ts`, `CLAUDE.md`, `tickets/README.md`, `public/assets/LICENSES.md`, and the tsconfig, vite and eslint configs.
- The main checkout is for merging and read-only checks; edits happen in worktrees. Scratch files (scripts, notes, throwaway output) go in `~/.scratch/`. Never `~/claudetmp/` and never `/tmp`.
- No dependency changes outside a ticket that names them. Never read `.env*` or `~/.ssh`.
- No bare `until`/`while ... sleep` shell loops: use `run_in_background` or Monitor (a hook blocks them).
- The owner wants lots of documentation under `docs/`. Docs describe only what exists; mark planned items `(planned)`.

## Lessons learned

- One main session per repo. Two main sessions merging into one `master` at once collided; check `git worktree list` and recent `master` commits before dispatching.
- Tell a builder when anything else may write to its worktree (another agent, the main session editing the ticket). An unexpected diff is otherwise either clobbered or reported as a stop.
- Builders confirm `pwd` and `git rev-parse --show-toplevel` are inside their worktree before committing. Agent shells reset their cwd between calls, so use absolute paths.
- To re-land a reverted ticket, never merge master into the old branch and revert the revert: that once undid other tickets' work and reset their statuses. File a new ticket, branch fresh from master, and bring over only the ticket's own files (`git checkout <good-sha> -- <files>`), as T-0320 did for T-0039. `merge.ts` refuses a reverted ticket id (exit 6).
- Tickets the main session creates take ids after every id in `git log --all`, not just in `tickets/` and `tickets/done/`, so they never clash with ids landing hands out.
- Vitest only collects `src/**/*.test.ts` (`vite.config.ts`). A test elsewhere is silently skipped; only `tools/ci/*.test.ts` run, through `node --test`.

## Phaser 4

The API differs from Phaser 3. Before writing Phaser code, read the matching `node_modules/phaser/skills/*/SKILL.md` (scenes, v3-to-v4-migration, filters-and-postfx, text, input).
