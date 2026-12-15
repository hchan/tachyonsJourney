---
id: T-1321
title: Builder gate must not rewrite the main checkout node_modules links
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/ci/dispatch.ts, tools/ci/dispatch.test.ts]
---
## Goal
A pnpm install (or prettier via pnpm exec) run inside a builder worktree, whose node_modules is a symlink to the main checkout, rewrote the main node_modules links (phaser, three, vite, vitest, scoped packages and the .pnpm/node_modules virtual store, 121 links) so they pointed into .claude/worktrees/tNNNN/node_modules. It still resolved through the loop, but ci:prune of that worktree would break the main checkout. The main session repaired the links by hand on 2026-12-15. Find which step does it (gate install step, corepack pnpm exec, or dispatch linking) and stop it, for example by a real node_modules copy via hardlinks or by env that stops pnpm from touching it, or by a post-gate check that fails when main node_modules links point into a worktree. Failing test first for whichever guard you add. Read tools/ci/ first; keep any change to shared config files out of scope and report them as a follow-up. Run code-reviewer.
