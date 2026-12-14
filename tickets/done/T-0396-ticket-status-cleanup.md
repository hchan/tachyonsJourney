---
id: T-0396
title: Ticket status cleanup after the 2026-12-01 audit
kind: process
status: done
chapter: none
size: S
model: sonnet
depends: []
files:
  - tickets/done/T-0044-a11y-pass.md
  - tickets/done/T-0056-browser-matrix.md
  - tickets/done/T-0059-credits-and-licences.md
  - tickets/done/T-0062-spoken-text-field.md
  - tickets/done/T-0070-player-shell-epic.md
  - tickets/T-0099-release-dry-run.md
  - tickets/done/T-0113-glb-budget-check.md
  - tickets/done/T-0169-art-import.md
  - tickets/done/T-0170-art-pipeline-docs.md
  - tickets/done/T-0171-chapter-art-type.md
  - tickets/done/T-0172-art-slot-catalog.md
  - tickets/done/T-0191-process-docs-match-tools.md
  - tickets/done/T-0244-settings-controls-scroll.md
  - tickets/done/T-0247-qa-matrix-overlays.md
  - tickets/done/T-0329-qa-register-playthrough.md
---

## Goal

This ticket explicitly allows editing the `status:`, `depends:` and notes of the tickets listed. Add a dated note (2026-12-01, audit) with the evidence to each.

Close:
- T-0062 → `done`: `src/story/types.ts` has `spoken?: string`, used in ch09; landed with T-0061.
- T-0329 → `dropped`: reverted (6069427), superseded by T-0339 (`tools/qa/run.ts` has `play`).
- T-0244 → `dropped`: superseded by T-0230/T-0241/T-0243 (`HIT_CSS`, sticky Done footer).
- T-0056 → `done`: `size` is in `gate`; the manual device pass is covered by T-0099's checklist.
- T-0113 → `dropped`: superseded by T-0165 (`tools/ci/glb-budget.ts`); budgets still need the owner.
- T-0059 → `done`: `CreditsPanel.ts` and `creditsSource.ts` read `LICENSES.md` (T-0301, T-0308, T-0346).
- T-0070 → `done`: epic with no open children.

Update:
- T-0099 → `blocked` on D4, D9, D10 and a person running T-0060; remove T-0059 and T-0044 from `depends`.
- T-0191 → `ready`; drop its "commit the pending edits" item (already fixed).
- T-0247 → `ready`, trimmed to what is missing: the 5120x2880 size, three.js buffer equals Phaser buffer, nothing leaves the viewport. Files: `tools/qa/resolutions.ts`, `tools/qa/suites/matrix.ts`, `tools/qa/resolutions.test.ts`, `docs/qa/resolutions.md`.
- T-0044, T-0169, T-0170, T-0171 → `ready` (their depends are done; check). T-0170: mark budgets "owner to confirm".
- T-0172 → `ready` with `depends: [T-0171]`; fix its truncated `files:` list (include `src/three/assets/GltfAssets.test.ts` if that is what it meant).

If a ticket's depends are not all done, leave it as it is and say so. Do not edit code or any other file.

## Acceptance

- `corepack pnpm tickets:lint` is clean and `tickets:ready` lists the newly ready tickets.
- `corepack pnpm gate` exits 0.
