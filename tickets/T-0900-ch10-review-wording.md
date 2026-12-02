---
id: T-0900
title: ch10 wording fixes from science and tone reviews (draft for owner)
kind: content
status: ready
chapter: ch10
parent: T-0040
priority: high
size: M
model: sonnet
depends: [T-0820]
files: [src/story/chapters/ch10-the-runaway-galaxies.ts, src/story/glossary.ts, src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts, src/core/redshift.ts, src/core/redshift.test.ts, docs/SCIENCE-NOTES.md, docs/story/VOICE.md, docs/story/CAST.md]
---
## Goal
Apply the 2026-12-01 science-fact-checker (pass) and dialogue-tone-editor (pass with changes) findings on ch10. All new text is **draft for owner**; ch10 stays `status: 'draft'`. Keep every science tag. Story lint: line <= 25 words, fact <= 35; no capital-letter abbreviations except DNA, ESA, DESI; hints say "try again".
Line numbers are approximate; find the ids.
1. `:76` (ruler beat, hydrogen line): "Many galaxies glow with hydrogen, the simplest stuff in the universe. Hydrogen paints a bright line at one exact colour. Watch it slide towards red." (split across lines if needed)
2. `ch10.fact.rate`: explain light-year: "A light-year is how far light travels in a year. For every 3.3 million light-years further, a galaxy moves away about 70 kilometres per second faster." If "scientists are still checking" no longer fits, move it to a tip or keep it only if within 35 words.
3. `ch10.fact.space-stretches`: "Far galaxies are mostly not flying through space like rockets. The space between them is growing. Nearby galaxies held by gravity can still move closer: Andromeda, our big neighbour galaxy, is heading our way." Must be <= 35 words; trim if over (e.g. drop "big").
4. "The oldest light" -> "The oldest light we can see" (`ch10.afterglow` ~:101 and glossary.ts Cosmic microwave background ~:133). ~:106 "travelled about" -> "travelled for about".
5. howToPlay (both uses, ~:175, ~:190): "Drag a galaxy card into place, or choose it and press Move left or Move right. Put the nearest galaxy on the left, then press Check." Check the button labels and keyboard in RedshiftGame.ts really match (Left/Right keys may still work; the text names the buttons).
6. Miss message: `COPY.miss` -> "Nearly! Try again when you're ready."; `hintFor` -> "Look at the ${a} and the ${b}. The redder line is usually further away." Keep any existing "You can try again as often as you like" requirement the tests enforce.
7. CAPTION (RedshiftGame ~:30): "Each strip goes from violet on the left to red on the right. The numbers are nanometres, tiny steps far smaller than a hair."
8. `ch10.tip.ruler` body: "Nobody can walk to a galaxy with a tape measure. Stretched light works as a ruler instead."
9. `ch10.ruler.1`: "On Earth, in the 1920s, astronomers spotted the same reddening with big telescopes."
10. `ch10.fact.redshift`: "Usually, the further the galaxy, the bigger its redshift."
11. Card readings show whole nanometres (`toFixed(0)`).
12. `ch10.fact.infrared`: append "The James Webb Space Telescope sees infrared, because light from the most distant galaxies has been stretched into infrared." if within 35 words (else skip).
13. Docs: SCIENCE-NOTES.md:3 "SN-043 to SN-046" -> "SN-043 to SN-047"; line ~106 science-fact-checker verdict: pass (2026-12-01), owner review pending. VOICE.md speaker table: add Ingrid row "Warm, a little dry, well-travelled | Gentle corrections ('Usually.'), stretch puns | Lecturing; long number lines". CAST.md: one line on how Ingrid sounds.
## Acceptance
- [ ] Tests fail first where code changes: hint text, whole-nm card readings, caption.
- [ ] Story lint and all story/contract tests pass; `corepack pnpm gate` exits 0.
- [ ] Report lists every changed player-facing string, before and after.
## Notes / DO NOT
Do not change facts' science tags, chapter order, Director.ts, types.ts or chapters/index.ts. Main session runs science-fact-checker and dialogue-tone-editor afterwards.
