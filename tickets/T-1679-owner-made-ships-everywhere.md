---
id: T-1679
title: Treat owner-made as cleared in the credits, the licence test and the doc
kind: code
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1678]
files: [src/core/licences.ts, src/core/licences.test.ts, src/game/licenses.test.ts, docs/ASSET-LICENSES.md]
---
## Goal
T-1678 lets the deploy check ship `owner-made` assets, as docs/ASSET-LICENSES.md says. Three places still disagree with it:
- `isUncleared` in src/core/licences.ts:53 treats only `cleared` as cleared, so CreditsPanel would label an owner-made asset "(Not cleared)".
- The `ALLOWED` list in src/game/licenses.test.ts:20 lacks `owner-made`, so a LICENSES.md row set to `owner-made` turns the test red.
- docs/ASSET-LICENSES.md:48 still says release-assets fails "a row that is not `cleared`".

Fix all three:
- Export one `SHIPPABLE_STATUSES = ['cleared', 'owner-made']` from src/core/licences.ts and use it in `isUncleared`. Keep the check case-insensitive and trimmed, and keep deny-by-default.
- Add `owner-made` and `blocked` to `ALLOWED` in licenses.test.ts.
- Update the doc sentence to say cleared or owner-made.

Do not touch public/assets/LICENSES.md (single-writer file); flipping its rows is a separate step. Don't change tools/ci (src must not import from tools, nor the reverse).

## Acceptance
- [ ] Fails first: a new licences.test.ts case expects `isUncleared` to be false for an `owner-made` row and fails on today's code.
- [ ] Whole-folder vitest on src/core and src/game, typecheck and lint pass. code-reviewer afterwards.
