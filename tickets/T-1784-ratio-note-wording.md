---
id: T-1784
title: Science notes back up the ratio and spectrum cards
kind: content
status: ready
chapter: ch09-smartest-man
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1764, T-1778]
files: [docs/SCIENCE-NOTES.md, src/story/miniGameLines.ts, src/core/ratio.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
From the science review of T-1763. Tags do not change. Use this wording exactly.

- **Ratio note** (`RATIO_LINES.ruleNote`): "The 2 : 5 mix is real. Making it balance is our game rule." Now it says the balance is "not a measurement" while the mission says to match the real universe. Update the test that pins it.
- **`src/core/ratio.ts` header:** say the same. The 2 : 5 mix is measured (`ch09.fact.ratio-real`); that it balances is the game rule. Comment only.
- **SN-022**, append: "Green (about 500 to 570 nm) is near the middle of the visible spectrum. A green photon has far less energy than a gamma ray."
- **SN-008**, append: "Dark matter to dark energy is about 2 : 5. The expansion is speeding up (SN-084)."
- **SN-083**, add the source "Rubin, Ford and Thonnard (1980), Astrophysical Journal" (21 spiral galaxies; the 1970 paper covers Andromeda only).
- **SN-085**, replace the "Physics expects ... may have been smooth" sentence with: "Standard physics expects the hot early universe to have changed state as it cooled, but smoothly, not suddenly like freezing water. Sharper changes are possible but unproven."

## Acceptance
- Fails first: the ratio note test expects the new line.
- `scienceNoteLinks.test.ts` stays green and unedited.
- Gate green, including build.
