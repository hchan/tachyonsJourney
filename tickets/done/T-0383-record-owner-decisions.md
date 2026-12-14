---
id: T-0383
title: Record the owner's delegated decisions (licences, science wording, ch10, preview, endings)
kind: docs
status: done
chapter: none
size: S
model: sonnet
depends: []
files:
  - docs/RELEASE-CHECKLIST.md
  - docs/GAME-DESIGN.md
  - tickets/done/T-0089-ch09-ratio-target.md
  - tickets/done/T-0092-drop-unlicensed-assets.md
  - tickets/T-0095-licence-paperwork.md
  - tickets/done/T-0143-science-fixes-ch01-06.md
  - tickets/done/T-0144-science-fixes-ch07-12.md
---

## Goal

On 2026-12-01 the owner told the main session "you decide" on these open questions. Record the decisions. This ticket explicitly allows editing the `status:` and notes of the five tickets listed in `files`.

`docs/RELEASE-CHECKLIST.md`, "Owner decisions" table: add a "Decision (2026-12-01)" column, or a line under the table per id:
- **D1 music:** DROP. Ship without music.
- **D2 Stoney Billy:** DROP. Use the Tangerine/serif stack.
- **D3 sound effects and `particle.png`:** DROP the sounds; draw the particle at runtime.
- **D4 sprites and balls own work:** still OPEN. Only the owner can confirm authorship. It still blocks a public release.
- **D5 Tangerine:** the builder checks the upstream Google Fonts OFL-1.1 release.
- **D6 privacy contact:** none. The page says no data is collected and gives no contact line.
- **D7 repo visibility:** the repo is public (checked 2026-12-01). The unlicensed files in `legacy/` and in git history are therefore already published. Removing them from history needs a rewrite and a force-push, or making the repo private. Both are the owner's call and stay OPEN. Dropping the files from `public/` (T-0092) is done either way.
- **D8:** accept plan B from ADR 0002 (bake the 3D to sprites or video) if three.js fails the browser checks, instead of holding the release.
- **D11:** ship an early preview, labelled, with chapter 10 as its placeholder.
- Leave D9 and D10 open, unchanged.

`docs/GAME-DESIGN.md`: D5 (ending choice) is decided as the canonical ending only, with a menu or tug-of-war later. Mark it decided. Leave D1 to D4 there unchanged.

Ticket updates:
- **T-0092:** `status: ready`. In its notes, record that D1 to D3 are answered: use the DROP/REPLACE defaults in its table.
- **T-0095:** stays `blocked`. Note that D5 is answered (check upstream) and only D4 is open.
- **T-0143 and T-0144:** `status: ready`. Note "owner delegated approval 2026-12-01; apply the fact-checker wording as listed; science-fact-checker and dialogue-tone-editor must be clean".
- **T-0089:** `status: ready`, with `depends: [T-0143, T-0144]` because they share files. Record the choice: 2 : 5 dark matter to dark energy, the target already in ch09 data since T-0306. What remains is the acceptance test pinning `howToPlay` and the `ch09.fact.ratio-game` wording.

Docs describe only what exists. Mark follow-up work `(planned)`.

## Acceptance

- Each decided id shows its decision and the date. D4, D7, D9 and D10 are visibly still open.
- The five tickets have the statuses above.
- `corepack pnpm gate` exits 0, including the docs-links check and `tickets:lint`.
