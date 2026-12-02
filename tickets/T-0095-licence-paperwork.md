---
id: T-0095
title: Record the owner's licence answers and ship the Tangerine OFL text
kind: docs
status: blocked
chapter: none
parent: T-0090
size: S
model: sonnet
depends: [T-0092]
files: [public/assets/LICENSES.md, docs/ASSET-LICENSES.md, public/assets/fonts/OFL-Tangerine.txt]
---
## Goal
Blocked on owner decisions D4 and D5 in `docs/RELEASE-CHECKLIST.md`. Paperwork only:
- Owner-made files (two Tachyon spritesheets, red and blue balls): copy the owner's written
  confirmation (date and sentence) into the rows and set `cleared`.
- Tangerine Regular and Bold: confirm OFL-1.1 against the upstream release (Google Fonts
  repository), save the licence text as `fonts/OFL-Tangerine.txt` with its own row, set
  both font rows `cleared` with the URL and check date.
- Mirror the status changes in `docs/ASSET-LICENSES.md`.

## Acceptance
- [ ] `corepack pnpm test` exits 0 (`licenses.test.ts` sees a row for the new txt file).
- [ ] After `corepack pnpm build`, `node tools/ci/release-assets.ts` (T-0091) exits 0, or
  lists only files the owner has not answered for.

## Notes / DO NOT
- Never write `cleared` without all six items from "How to fill a row" in
  `docs/ASSET-LICENSES.md`. No confirmation, no flip.
- Runs after T-0092 (same `LICENSES.md`); T-0059 runs after this.

## Owner decision (2026-12-01)
D5 is answered: check the upstream Google Fonts release. 

D4 is answered too (2026-12-01): the legacy sprites, balls and icon are the owner's own work, made in a simple paint program, to be replaced by new art. Their rows in `docs/ASSET-LICENSES.md` are `owner-made`. Status is left for the main session.
