---
id: T-1248
title: Re-land Pages dist scans (after dist-refs fix)
kind: ci
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: [T-1247]
files: [.github/workflows/pages.yml, tools/ci/pages-workflow.test.ts]
---
## Goal
T-1244 was reverted (dist-refs failed on the real build). Re-land it from fresh master: bring over only the two files with `git checkout b4537c60 -- .github/workflows/pages.yml tools/ci/pages-workflow.test.ts`; do NOT merge or revert-the-revert. Before committing, build with VITE_BASE=/tachyonsJourney/ into ~/.scratch and prove the exact workflow commands (no-network.ts and dist-refs.ts with the same base argument) exit 0 on it; paste the output in the report. Never trigger or push a workflow.
