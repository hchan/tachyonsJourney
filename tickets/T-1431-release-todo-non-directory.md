---
id: T-1431
title: release-todo.ts exits 2 for a non-directory path and skips broken symlinks
kind: ci
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/release-todo.ts, tools/ci/release-todo.test.ts]
---
## Goal
The script only checks `existsSync(dist)`. A file path makes `readdirSync` throw ENOTDIR and a dangling symlink makes `readFileSync` throw ENOENT; both exit 1, which the docs define as "TODO(owner) found". Copy the `isDirectory()` guard (exit 2, usage-style message) and the files-only walk from `tools/ci/dist-refs.ts`; skip dangling symlinks quietly. Exit codes otherwise unchanged (check `tools/ci/exit-codes-doc.test.ts` and the doc it reads).
Fails first: a plain file as the path gives exit 2; a dangling symlink in dist gives exit 0 with no stack trace.
