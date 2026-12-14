---
id: T-0670
title: Record owner decisions of 2026-12-01 (D4, D7, D9, D10, bonus placement, faces, T-0055 split)
kind: docs
status: done
chapter: none
size: S
model: sonnet
priority: high
depends: []
files: [docs/RELEASE-CHECKLIST.md, docs/ASSET-LICENSES.md, docs/GAME-DESIGN.md, docs/BUNDLE-SIZE.md, docs/MINIGAMES.md, tools/ci/size-check.ts, tickets/done/T-0093-playwright-smoke.md, tickets/done/T-0094-bundle-size.md, tickets/T-0095-licence-paperwork.md, tickets/done/T-0175-cast-portraits.md, tickets/done/T-0055-endings-other-four.md]
---

## Goal

The owner decided, in conversation on 2026-12-01 (quote the decision, not the conversation):

- **D4:** the legacy sprites, balls and icon are the owner's own work, made in a simple paint program; they will be replaced by new art. Set those `owner-made-unconfirmed` rows in ASSET-LICENSES.md to an owner-made status the doc already defines or add `owner-made` to its status list ("owner states own work, 2026-12-01; to be replaced"). RELEASE-CHECKLIST D4: DECIDED.
- **D7:** rewrite history to remove the unlicensed music, font, Arial bitmap fonts, sound effects and particle texture, and force-push. Mark D7 DECIDED and "(planned)" for the rewrite itself (the main session runs it; do not run it).
- **D9:** accept the T-0094 budgets. Drop "(provisional)" from `tools/ci/size-check.ts` messages (and its test, if one pins the text: add it to your report) and from BUNDLE-SIZE.md. T-0094 notes D9 decided.
- **D10:** no `@playwright/test`. Blocker 6 (browser smoke on the Pages base path) uses the repo's own `tools/qa` headless-Chrome runner instead. T-0093: `dropped`, reason in body.
- **Bonus games:** they live in the Explore menu, each unlocked after its chapter is finished. GAME-DESIGN.md and MINIGAMES.md: one short paragraph each, placement marked `(planned)` until built.
- **T-0175:** 2D drawn faces on procedural orbs confirmed (Molly, dinosaurs and props stay 3D). Remove its OWNER DECISION line, note the decision; leave status for the main session.
- **T-0055:** owner approved splitting it; set `dropped` with "split into smaller tickets by the main session, 2026-12-01".

Docs describe only what exists. Do NOT run Prettier outside these files.

## Acceptance

- [ ] `corepack pnpm docs:planned` and `corepack pnpm tickets:lint` pass.
- [ ] `corepack pnpm gate` exits 0.
