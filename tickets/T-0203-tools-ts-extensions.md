---
id: T-0203
title: Allow .ts import extensions under tools/ (tsconfig)
kind: ci
status: ready
chapter: none
parent: T-0160
size: S
model: sonnet
depends: [T-0160]
files: [tsconfig.json, tools/gpu/config.ts, tools/ci/gpu-config.test.ts]
---
## Goal
Node runs `tools/**/*.ts` with type stripping, so relative imports need a `.ts` extension, but tsconfig lacks `allowImportingTsExtensions` (TS5097). T-0160 works around it with `@ts-expect-error` on four imports. Enable the option (noEmit is already set), then remove those comments. tsconfig.json is a shared file: one builder only.

## Acceptance
- [ ] No `@ts-expect-error TS5097` left in the repo; `corepack pnpm gate` green.
