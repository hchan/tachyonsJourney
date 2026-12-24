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
files: [docs/SCIENCE-NOTES.md, src/story/miniGameLines.ts, src/core/ratio.ts, src/game/minigames/ratio/RatioMixerGame.test.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch10-the-runaway-galaxies.ts]
---
## Goal
From the science review of T-1763. Tags do not change. Use this wording exactly.

- **Ratio note** (`RATIO_LINES.ruleNote`): "The real universe has a mix close to 2 : 5. The balancing is a rule we made up for this game." Now it says the balance is "not a measurement" while the mission says to match the real universe. Update the test that pins it.
- **`src/core/ratio.ts` header:** say the same. The 2 : 5 mix is measured (`ch09.fact.ratio-real`); that it balances is the game rule. Comment only.
- **SN-022**, append: "Green (about 500 to 570 nm) is near the middle of the visible spectrum. A green photon has far less energy than a gamma ray."
- **SN-008**, append: "Dark matter to dark energy is about 2 : 5. The expansion is speeding up (SN-084)."
- **SN-083**, add the source "Rubin, Ford and Thonnard (1980), Astrophysical Journal" (21 spiral galaxies; the 1970 paper covers Andromeda only).
- **SN-085**, replace the "Physics expects ... may have been smooth" sentence with: "Standard physics expects the hot early universe to have changed state as it cooled, but smoothly, not suddenly like freezing water. Sharper changes are possible but unproven."
- **`ch04.tip.eye-green`**, second sentence becomes: "Picture a green lamp and a deep red lamp, giving out equal light energy. The green one looks much brighter!" The first sentence stays.
- **`ch10.tip.ruler`**, second sentence becomes: "Luckily, Hubble and Lemaître showed that stretched light can be our ruler for far galaxies." The first sentence stays.
- `docs/SCIENCE-NOTES.md`: remove the "Chapter 8 mammals" open item. SN-004, SN-005, SN-079 and SN-095 cover it.
- Do not put "2 : 5" in a mini-game tip body: `ch09-ch12-tips.test.ts` bans it.

## Acceptance
- Both tips stay within the 35-word cap.
- Fails first: the ratio note test expects the new line.
- `scienceNoteLinks.test.ts` stays green and unedited.
- Gate green, including build.
