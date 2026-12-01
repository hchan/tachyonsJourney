---
id: T-0091
title: Pages deploy refuses any shipped asset without a cleared licence row
kind: ci
status: review
chapter: none
parent: T-0090
size: S
model: sonnet
depends: []
files: [tools/ci/release-assets.ts, tools/ci/release-assets.test.ts, .github/workflows/pages.yml]
---
## Goal
Make a public deploy impossible while any shipped file is not cleared. A Node script reads
`public/assets/LICENSES.md` (same row parsing as `src/game/licenses.test.ts`), walks
`dist/assets/` after a build, and exits 1 listing every shipped file whose row status is
not `cleared` (or which has no row). Exit 0 when all are cleared, exit 2 when `dist/` is
missing. `pages.yml` runs it between `pnpm build` and `upload-pages-artifact`.

The normal gate does NOT run it (master is allowed to carry UNKNOWN assets; only the deploy
is not). Keep `src/game/licenses.test.ts` as is.

## Acceptance
- [ ] `tools/ci/release-assets.test.ts` (runs under `node --test`) covers: all cleared -> 0;
  one `UNKNOWN` -> 1 and names the file; `owner-made-unconfirmed` -> 1; file without a row
  -> 1; missing dist -> 2. It fails without the script.
- [ ] On today's repo `corepack pnpm build && node tools/ci/release-assets.ts` exits 1 and
  lists the music and `STONB___.TTF` among others.
- [ ] `pages.yml` runs the check before the upload step; the deploy job's permissions stay
  `pages: write` and `id-token: write` only.

## Notes / DO NOT
- Status match is case-insensitive; only the exact word `cleared` passes.
- Vite copies `public/` into `dist/` unchanged, so `dist/assets/<path>` maps to the
  `LICENSES.md` path. Hashed build output (`dist/assets/*.js`, `*.css`) is code, not a
  licensed asset: skip files Vite emitted (match the row paths, not the whole folder) and
  say so in a comment. Check what `dist/assets` really contains before deciding.
- Do not edit `LICENSES.md` or `package.json`.
