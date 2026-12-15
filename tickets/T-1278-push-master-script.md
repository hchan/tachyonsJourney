---
id: T-1278
title: push:main script: one green-checked fast-forward push, run by the owner
kind: code
chapter: none
status: ready
priority: normal
size: M
model: sonnet
depends: []
files: [tools/ci/push-master.ts, tools/ci/push-master.test.ts, package.json, docs/ci/PUSHING.md]
---
## Goal
Owner asked for a push script like the tamingTheElements push:main idea. Add tools/ci/push-master.ts and a package.json script push:main (the ticket names the package.json edit; no dependencies). It refuses unless: current branch is master, working tree clean, local master has a recorded green gate for its exact sha (run corepack pnpm gate itself, or read a fresh gate result file under ~/.scratch/ keyed by sha), and origin/master is an ancestor of HEAD (fast-forward only). Then it does one plain git push origin master through a lock file, never forced, never tags, never other branches. Support --dry-run that prints what it would do. Exit codes documented. The OWNER runs it from their own terminal; builders and agents never run it for real (tests use a temp bare repo and fake gate runner). It must not try to remove, edit or work around any push hook: if the push is rejected, print the hook output and exit non-zero. No host details. Document in docs/ci/PUSHING.md (describe only what exists). Reviewer: code-reviewer, docs-reviewer.
