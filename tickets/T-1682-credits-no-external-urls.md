---
id: T-1682
title: Keep external URLs out of the credits bundle (LICENSES.md rows)
kind: fix
status: ready
chapter: none
parent: T-0090
size: S
model: sonnet
priority: high
depends: [T-0095]
files: [public/assets/LICENSES.md, src/game/ui/creditsSource.test.ts]
---
## Goal
`src/game/ui/creditsSource.ts` imports public/assets/LICENSES.md with `?raw`, so its text ships in the bundle. T-0095 added `https://github.com/...` and `https://raw.githubusercontent.com/...` to the Tangerine rows. As a result, `tools/ci/no-network.test.ts` "the real repo is clean" fails whenever a `dist/` exists: it reported 3 `external-url` hits in dist/assets/creditsSource-*.js after landing T-1681. Master is red and merging is frozen.

- In public/assets/LICENSES.md, write those sources without a scheme, for example "google/fonts repository on GitHub, folder ofl/tangerine (METADATA.pb ...)" and "OFL.txt from the google/fonts repository, folder ofl/tangerine, fetched 2026-12-20". Keep every other fact in the row. docs/ASSET-LICENSES.md keeps the full URLs; it is not bundled.
- Add a test in creditsSource.test.ts: no text in the real LICENSES.md matches the no-network URL pattern, meaning no `://` and no `//host.tld` after a quote, bracket or `=`. Copy the pattern in the test with a comment naming tools/ci/no-network.ts. Do not import tools/ code from src (depcruise).

## Acceptance
- [ ] Fails-first: the new test fails on the current LICENSES.md.
- [ ] The whole vitest suite, `corepack pnpm test`, typecheck and lint pass. Headless only; no build.
