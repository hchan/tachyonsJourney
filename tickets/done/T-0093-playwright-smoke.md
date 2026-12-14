---
id: T-0093
title: Automated browser smoke test with Playwright (adds @playwright/test)
kind: ci
status: dropped
chapter: all
parent: T-0090
size: M
model: sonnet
depends: []
files: [package.json, pnpm-lock.yaml, tests/e2e/playwright.config.ts, tests/e2e/smoke.spec.ts, .gitignore, .github/workflows/ci.yml, docs/E2E.md]
---
## Goal
Dependency change named here: add `@playwright/test` as an exact-pinned devDependency
(newest stable at build time). No other dependency.

A smoke spec that runs against a production build served by `vite preview` under the real
Pages base (`VITE_BASE=/tachyonsJourney/`, URL `/tachyonsJourney/`), Chromium only:
1. The page loads with no `pageerror` and no `console.error`.
2. Every request goes to the preview origin: no runtime network calls (CLAUDE.md), and no
   response is 404 (catches base-path bugs).
3. The Title's DOM text is visible; the start control works by keyboard (Enter/Space).
4. The first story beat's DOM text appears (take the text from the ch01 data, not a literal).
5. `#game canvas` exists; if `#three-layer canvas` exists, its bounding rect matches the
   Phaser canvas within 1 CSS px.

Scripts: `e2e` (`playwright test -c tests/e2e/playwright.config.ts`) and `e2e:install`
(`playwright install --with-deps chromium`). `e2e` is NOT in `gate` yet (see
`docs/OPTIMISTIC-CI.md`, "Nightly e2e" trigger); `ci.yml` gets a separate `e2e` job after
`gate`. `.gitignore` gets `test-results/` and `playwright-report/`.

## Acceptance
- [ ] `corepack pnpm e2e` exits 0 locally after `e2e:install`.
- [ ] Shown failing without the change it guards: with a deliberate bad asset path in a
  scratch copy, step 2 fails (record the output in the commit body, do not commit the break).
- [ ] `corepack pnpm gate` exits 0; vitest does not collect the spec (`tests/e2e` is outside
  `src/**/*.test.ts`), and the spec typechecks (`tests` is already in `tsconfig.json`).
- [ ] `docs/E2E.md` explains how to run it and what it checks.

## Notes / DO NOT
- Do not edit `tsconfig.json`, `vite.config.ts` or `eslint.config.js`. If lint rejects the
  spec, report it as a follow-up rather than loosening a rule.
- WebKit and Firefox projects are a follow-up (T-0056 browser matrix), not this ticket.
- Browser binaries download at install time in CI; the game itself makes no network calls.
- Run `corepack pnpm install` once (lockfile changes); this is a risky-path diff: full gate.

## Dropped 2026-11-30
Replaced by the QA runner plan T-0221..T-0227 (raw CDP, no Playwright).

Owner decision D10 (2026-12-01): no `@playwright/test`. Blocker 6 (browser smoke on the Pages base path) uses the repo's own `tools/qa` headless-Chrome runner.
