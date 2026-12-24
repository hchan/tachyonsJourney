---
id: T-1763
title: Link every chapter fact to a science note
kind: content
status: ready
chapter: none
parent: none
priority: normal
size: M
model: sonnet
depends: []
files: [docs/SCIENCE-NOTES.md, src/story/scienceNoteLinks.ts, src/story/scienceNoteLinks.test.ts, src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch05-ch09.test.ts, src/game/minigames/ratio/RatioMixerGame.test.ts, docs/TESTING.md]
---
## Goal
17 of the 59 chapter facts have no science note, so nothing checks their tag. Link them all, and make a missing link fail the test. Rows drafted by the main session; use them exactly.

1. Append these rows after SN-070 in `docs/SCIENCE-NOTES.md`:

```
| SN-071 | 01 | What happened in the first Planck time is unknown (`ch01.fact.planck-unknown`) | established | It is a fact that we do not know. General relativity and quantum physics have not been joined into one tested theory, so nothing we have describes that moment. | Cosmology textbook | 2026-12-23 |
| SN-072 | 01 | Tachyons spin inside the singularity (`ch01.fact.inside`) | what-if | Story only. Tachyons are hypothetical (SN-015) and nobody knows what the start was like (SN-017). | Story | 2026-12-23 |
| SN-073 | 03 | A bit under half of sunlight is visible and most of the rest is infrared (`ch03.fact.sunlight`) | established | By energy, above the air: about 38% visible (400 to 700 nm), about 53% infrared and under 10% ultraviolet. Near the ground the visible share is a little over 40%. The split depends on where "visible" is cut off. | ASTM E490 solar spectrum, as tabulated in the Ocean Optics Web Book | 2026-12-23 |
| SN-074 | 05 | The habitable zone is where a planet could have liquid water on its surface (`ch05.fact.zone`) | established | This is a definition. Being in the zone does not prove a planet has water or life; air matters too. For life needing it, see SN-025. | Kasting, Whitmire and Reynolds (1993), Icarus | 2026-12-23 |
| SN-075 | 05 | Every living thing we know of needs liquid water (`ch05.fact.water`) | established | True of all known life, which is all from Earth. Some life can survive dried out, but it needs water to grow. Life elsewhere may differ (SN-025). | Biology textbook | 2026-12-23 |
| SN-076 | 06 | The oxygen we breathe and the iron in our blood were made in stars (`ch06.fact.stardust`) | established | Stars and their explosions made nearly all elements heavier than helium. Most hydrogen in our bodies dates from the Big Bang, so "star stuff" is not every atom. | Burbidge, Burbidge, Fowler and Hoyle (1957), Reviews of Modern Physics | 2026-12-23 |
| SN-077 | 07 | The Sun is a Milky Way star about 4.6 billion years old (`ch07.fact.sun`) | established | The age comes from dating the oldest solids in meteorites, about 4.57 billion years. The Sun's light is close to white; air makes it look yellower. | Bouvier and Wadhwa (2010), Nature Geoscience 3, 637-641 | 2026-12-23 |
| SN-078 | 07 | Earth orbits in the Sun's Goldilocks zone (`ch07.fact.earth`) | established | Earth has had liquid water for most of its history. Distance is not the only reason: greenhouse gases keep it above freezing. Pushing Earth there is story only (SN-028). | Kasting, Whitmire and Reynolds (1993), Icarus | 2026-12-23 |
| SN-079 | 08 | Mammals have fur or hair and feed babies milk; the first lived alongside dinosaurs (`ch08.fact.mammals`) | established | Early mammals or their close relatives appear over 200 million years ago. Many new kinds appeared after the extinction 66 million years ago. | Palaeontology textbook | 2026-12-23 |
| SN-080 | 08 | Tachyon helps evolution along (`ch08.fact.help`) | what-if | Story only. Evolution itself is established and needs no helper. | Story; biology textbook for evolution | 2026-12-23 |
| SN-081 | 09 | Mass bends light, so far galaxies behind galaxy clusters look stretched into arcs (`ch09.fact.lensing`) | established | Bending was measured at the 1919 eclipse. The arcs show more mass than we can see. That the extra mass is dark matter is the leading explanation, so the card says "most scientists think". | Dyson, Eddington and Davidson (1920), Philosophical Transactions of the Royal Society A (bending); Cosmology textbook (cluster arcs) | 2026-12-23 |
| SN-082 | 09 | Galaxies form a web of threads and voids, built by dark matter's gravity (`ch09.fact.web`) | best-idea | The web itself is mapped by galaxy surveys. That dark matter built it comes from computer models that match the maps well. | Springel et al. (2005), Nature (Millennium Simulation) | 2026-12-23 |
| SN-083 | 11 | Galaxies spin as if unseen matter pulls on them (`ch11.fact.dark-matter`) | established | The outer parts of galaxies orbit too fast for the matter we see. Dark matter is the leading explanation; nobody has detected what it is made of. | Rubin and Ford (1970), Astrophysical Journal | 2026-12-23 |
| SN-084 | 11 | The expansion is speeding up; dark energy names the cause (`ch11.fact.dark-energy`) | established | Distant supernovae showed the speeding up in 1998. The cause is unknown (SN-070). DESI hints it may change over time. | Riess et al. (1998), Astronomical Journal; Perlmutter et al. (1999), Astrophysical Journal | 2026-12-23 |
| SN-085 | 12 | The early universe may have gone through phase transitions (`ch12.fact.phase`) | best-idea | Water freezing is an everyday phase transition. Physics expects the hot early universe to have changed state as it cooled, though some changes may have been smooth. Not the story's cosmic strings (SN-035). | Cosmology textbook | 2026-12-23 |
```

2. In `scienceNoteLinks.ts`, link each fact named in a row above to that row, plus `ch09.fact.ratio-real` to SN-008 and `ch10.fact.infrared` to SN-046.
3. Retag `ch09.fact.ratio-real` from `best-idea` to `established`: `ch11.fact.shares` gives the same Planck numbers as `established`. Update the three pins: `ch05-ch09.test.ts` (near lines 97 and 139) and `RatioMixerGame.test.ts` (near line 277). Check what line 97 really pins first; if it is another fact, leave it. Body text does not change.
4. SN-022: replace "ending mostly as visible light" with "ending mostly as visible and infrared light", so it agrees with SN-073.
5. `docs/SCIENCE-NOTES.md`: the scope text and the "Data link" row now say every chapter fact is linked (tips are not yet).
6. `docs/TESTING.md`: the `scienceNoteLinks.test.ts` bullet says every chapter fact must be linked. Also fix the `intro.contract.test.ts` bullet: it covers every mapped game id, not three games, and the roll-out sentence goes. Fix the `inlineText.contract.test.ts` bullet: its `PENDING` list is empty.

## Acceptance
- Fails first: a new test asserts every id in `CHAPTERS.flatMap((c) => c.facts)` has a link, and lists the 17 missing ones.
- The chapter 10 count test goes from 6 to 7.
- Every row tier equals its fact's tag.
- Gate green, including build. science-fact-checker reviews the rows.
