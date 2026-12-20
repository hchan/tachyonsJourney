---
id: T-0095
title: Record the owner's licence answers and ship the Tangerine OFL text
kind: docs
status: ready
chapter: none
parent: T-0090
size: S
model: sonnet
depends: [T-0092]
files: [public/assets/LICENSES.md, docs/ASSET-LICENSES.md, public/assets/fonts/OFL-Tangerine.txt, docs/RELEASE-CHECKLIST.md, src/core/licences.test.ts]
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

## Unblocked (main session, 2026-12-20)
D4 and D5 are both answered (above), so this is ready. Two changes to the goal:
- Owner-made rows get status `owner-made`, not `cleared`. Since T-1678 and T-1679, `owner-made` ships in the deploy check, the credits and the licence test. In the author/notes cells, copy the owner's statement from docs/ASSET-LICENSES.md ("owner states own work, made in a simple paint program, 2026-12-01"). Only rows for files that exist under public/assets/ change.
- Tangerine: fetch the upstream OFL text and METADATA from the google/fonts GitHub repository (ofl/tangerine/) with curl into ~/.scratch/t0095/ at build time. This is not a runtime call. Compare the SHA-256 of each upstream TTF with ours and record the result in the row notes or the doc. Set `cleared` only if all six "How to fill a row" items are met. If the hashes differ, still record the OFL text and URL, and say "upstream release, file differs" in the doc. Use `cleared` only if the copyright name table and the OFL licence still hold; otherwise leave the status and STOP and report.
- docs/RELEASE-CHECKLIST.md row 4 must say DONE once this lands, because tools/ci/release-checklist-doc.test.ts fails otherwise. Update the row and its "Waits on" cell.

Headless only; no `corepack pnpm build`. Acceptance becomes: `corepack pnpm test` (including licenses.test.ts and release-checklist-doc.test.ts), typecheck and lint pass. docs-reviewer afterwards.

## Files extended (main session, 2026-12-20)
`src/core/licences.test.ts` asserts that every real LICENSES.md row is uncleared, so it is added to the file list. Change that test to: every row whose status is outside SHIPPABLE_STATUSES is uncleared, and every row whose status is inside it is not. Keep a check that fails if a shippable row is ever flagged as uncleared. Tangerine hashes differ from upstream, but the name, version, copyright and OFL all match, so `cleared` with the note "upstream release, file differs" is accepted.
