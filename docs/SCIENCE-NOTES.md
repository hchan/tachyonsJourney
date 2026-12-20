# Science notes

Scope: every science claim in the story spec (`../README.md`) with its tier, a correction and a row id. Source of truth: `../README.md` today; `src/story` (chapters are built). Status: current for README text; the chapter 10 rows (SN-043 to SN-047) cite `ch10.fact.*` ids in `src/story`; other rows are not wired to story data yet `(planned)`.

## How to read this

Tiers match `.claude/rules/content-science.md` and the `tag` on every fact in `src/story/types.ts`:

| Tier | Meaning |
|---|---|
| established | Measured or tested many times. Safe to state as fact. |
| best-idea | The leading explanation today. Evidence is strong but not final. Say "scientists think". |
| what-if | Speculation, hypothesis or story. Never present as fact. |

Columns: `Id` (stable, never reused), `Ch` (chapter id number), `Claim as written` (README wording, shortened), `Tier` (tier of the corrected claim), `Correction`, `Source` (type of source to cite), `Reviewed`.
A row id goes in the data as `noteId`. Fixes to story text are tracked in T-0041; this file does not change the README.

Review status: `science-fact-checker` verdict is **pending** (not yet run on these rows). `Reviewed` shows the date a row was written, not a sign-off.

## Corrections to the README (known errors)

| Id | Ch | Claim as written | Tier | Correction | Source | Reviewed |
|---|---|---|---|---|---|---|
| SN-001 | 04 | Garry left the star in "only 50 million years" | established | A photon takes about 10,000 to 170,000 years to wander out of the Sun's core, not 50 million. | Solar physics textbook | 2026-11-30 |
| SN-002 | 06 | The star went supernova, then "imploded into a black hole" | established | The Sun will not go supernova. It becomes a red giant, then a white dwarf. Only stars many times heavier end as supernovae. | Stellar evolution textbook | 2026-11-30 |
| SN-003 | 06 | The star lasted 3 billion years, then went supernova | established | Stars heavy enough for a supernova live only millions of years. A star that lives billions of years ends as a white dwarf. | Stellar evolution textbook | 2026-11-30 |
| SN-004 | 08 | "6 great extinctions"; dinosaurs were "the 5th last" | established | Scientists count five mass extinctions in the past. The dinosaurs (about 66 million years ago) ended the fifth, the most recent. | Palaeontology review | 2026-11-30 |
| SN-005 | 08 | Humans, "aka homo erectus" | established | Humans are Homo sapiens. Homo erectus was an earlier species. Both are mammals and primates. | Anthropology textbook | 2026-11-30 |
| SN-006 | 09 | Einstein "proposed that the universe was still expanding" | established | Einstein first thought the universe was static and added a constant to keep it so. Friedmann and Lemaitre found expanding models. Hubble saw the expansion (1929). | History of science | 2026-11-30 |
| SN-007 | 09 | Einstein called his theory his "greatest blunder", and it was "correct" | best-idea | He called the constant his blunder. A cosmological constant is now one leading idea for dark energy, so the idea survived. | History of science | 2026-11-30 |
| SN-008 | 09 | Dark matter "25%" and dark energy "70%" of the universe's mass | established | Of all mass-energy: dark matter about 27%, dark energy about 68%, ordinary matter about 5%. Dark energy is not "mass". | Planck 2018 results | 2026-11-30 |
| SN-009 | 11 | Dark matter and dark energy are two forces "at war" | best-idea | Dark matter is unseen matter that adds gravity. Dark energy is whatever speeds up expansion. They do not fight. Call it a tug of war between gravity and expansion. | Cosmology review | 2026-11-30 |
| SN-010 | 11 | "As of 2015 scientists predicted ... a Big Freeze" | best-idea | Data favour endless expansion, so a cold, thin universe. Some newer results hint dark energy may change, so this stays open. | Survey results (Planck, DESI) | 2026-11-30 |
| SN-011 | 11 | Tachyon looks for "the furthest star" at the edge | established | The universe has no centre and no edge. We see only the observable universe, about 46 billion light-years in radius. | Cosmology textbook | 2026-11-30 |
| SN-012 | 12 | Temperature "drops to absolute zero" | established | Absolute zero (0 K) cannot be reached (third law of thermodynamics). The universe gets very close, never equal. | Thermodynamics textbook | 2026-11-30 |
| SN-013 | 12 | "At the center where the Big Bang started" | established | The Big Bang happened everywhere at once. There is no centre of the universe and no spot where it began. | Cosmology textbook | 2026-11-30 |
| SN-014 | 12 | Black holes "were all gone millions of years ago" | best-idea | Black holes could take about 10^67 to 10^100 years to fade by Hawking radiation, far beyond millions of years. | Theoretical physics review | 2026-11-30 |
| SN-015 | 01, 07 | Tachyon travels faster than light and has "no resting mass" | what-if | Tachyons are hypothetical. None has ever been seen. Nothing we know can go faster than light. "Relativistic mass" is an old term. | Physics textbook | 2026-11-30 |

## Claims that stand, with limits

| Id | Ch | Claim as written | Tier | Note | Source | Reviewed |
|---|---|---|---|---|---|---|
| SN-016 | 01 | Universe began at a "planck time" after the Big Bang | established | The Big Bang happened about 13.8 billion years ago. Planck time is about 5 x 10^-44 seconds. | Planck 2018 results | 2026-11-30 |
| SN-017 | 01 | Everything started in "a singularity" | best-idea | Our equations break down at the start, so we cannot say what it was. It was space itself growing, not an explosion into space. | Cosmology review | 2026-11-30 |
| SN-018 | 01 | Tachyon meets a Girl Tachyon in the crowd | what-if | Story only. Tachyons are hypothetical (see SN-015). | Story | 2026-11-30 |
| SN-019 | 02 | First stars appear about 200 million years after the Big Bang | best-idea | Estimates are 100 to 250 million years. Telescopes such as JWST are testing this. | Telescope survey | 2026-11-30 |
| SN-020 | 02 | Hydrogen "fuses" in a star to make energy | established | Hydrogen nuclei fuse into helium and release energy. Fusion powers stars. | Astrophysics textbook | 2026-11-30 |
| SN-021 | 03 | Gamma rays are born in the fusion in the star | established | Fusion makes gamma-ray photons. They lose energy as they scatter on the way out. | Astrophysics textbook | 2026-11-30 |
| SN-022 | 04 | Garry lost energy and became green light | established | Gamma rays scatter down to lower energy, ending mostly as visible light. The Sun's light peaks near green. | Solar physics textbook | 2026-11-30 |
| SN-023 | 04 | Gamma rays are the most energetic photons | established | Gamma rays have the shortest wavelengths and highest energy of all light. | Physics textbook | 2026-11-30 |
| SN-024 | 04 | Garry "took off at the speed of light" | established | Light travels at about 300,000 km per second in empty space. | Physics textbook | 2026-11-30 |
| SN-025 | 05 | Life needs a "Goldilocks zone" with liquid water | best-idea | The habitable zone is the band where liquid water could exist. It helps, but life elsewhere may differ. | Astrobiology review | 2026-11-30 |
| SN-026 | 06 | Plants use Garry's light for photosynthesis | established | Plants turn light energy into sugar. Light is absorbed, not "given a life". | Biology textbook | 2026-11-30 |
| SN-027 | 06 | Nothing escapes a black hole, not even light | established | Nothing escapes inside the event horizon. Escaping it is only possible in the story (SN-015). | Physics textbook | 2026-11-30 |
| SN-028 | 07 | Tachyon pushes Earth into the Goldilocks Zone | what-if | Earth formed in the zone about 4.5 billion years ago. Pushing a planet is story only. | Story | 2026-11-30 |
| SN-029 | 07 | Momentum is "relativistic mass times speed" | established | Momentum depends on speed and energy. Use "momentum" and skip "relativistic mass" for kids. | Physics textbook | 2026-11-30 |
| SN-030 | 09 | Einstein found special relativity and E=mc2 | established | Published in 1905. E=mc2 says mass and energy are two forms of the same thing. | History of science | 2026-11-30 |
| SN-031 | 11 | The universe expands faster than Tachyon can travel | established | Very distant galaxies recede faster than light. This is the stretching of space, not motion through it. | Cosmology textbook | 2026-11-30 |
| SN-032 | 11 | Big Crunch ending | what-if | Current data disfavour it. Present it as one possible ending, never a prediction. | Cosmology review | 2026-11-30 |
| SN-033 | 11 | Big Freeze ending | best-idea | The leading guess today. Also called heat death. Takes far longer than any human timescale. | Cosmology review | 2026-11-30 |
| SN-034 | 11 | Big Rip ending | what-if | Needs dark energy that grows stronger. Not supported by data. | Cosmology review | 2026-11-30 |
| SN-035 | 12 | The universe has a "phase transition" with "strings" like ice crystals | what-if | Cosmic strings are hypothetical and never seen. A vacuum phase transition is speculation. | Theoretical physics review | 2026-11-30 |
| SN-036 | 12 | A wormhole leads to another universe | what-if | Wormholes are solutions on paper. None has been seen. Other universes are speculation. | Theoretical physics review | 2026-11-30 |
| SN-037 | 12 | "Many centillion years later" | what-if | A centillion is 10^303 (short scale). Story timescale, longer than any physics forecast. | Story | 2026-11-30 |
| SN-038 | 03 | Garry's star is a younger Sun-like star, not "the first star" | established | The first stars lived only millions of years and had no heavy elements, so no planets. Garry's star formed billions of years later. Wording fixed in T-0143. | Astrophysics textbook | 2026-12-01 |
| SN-039 | 06 | Donum is a planet with plants and life | what-if | Donum is made up. Earth is the only place we know has life. Fact added in T-0143. | Story | 2026-12-01 |
| SN-040 | 01 | The tachyon pair spin together before the Big Bang | established | Linked (entangled) particles show matching or opposite spins when measured the same way, depending on how they were linked, and this is tested (2022 Nobel Prize press material, nobelprize.org). No message travels between them, so no faster-than-light signal. That the pair spins inside the singularity is story only (what-if). | University quantum-physics course notes on Bell states; nobelprize.org 2022 physics press material | 2026-12-01 |
| SN-041 | all | Cosmic calendar: 13.8 billion years squeezed into one year, with 14 events (T-0459) | established and best-idea | The calendar is a scale model, not a measurement: each event's date is `toCalendar` of its rounded "years ago" figure, with the Big Bang at 1 January 00:00:00 and today at 31 December 23:59:59. Each event keeps its own tier in `src/story/cosmicCalendar.ts`: the first stars, the Milky Way, the Moon and first life are best-idea, the rest established. Dates are rounded, so the panel says "about". | Astronomy and Earth-history textbooks; the Planck age of the universe | 2026-12-01 |
| SN-042 | all | "How do we know?": 18 discoveries from Rømer (1676) to the Planck mix (2018) (T-0461, T-0547) | established | Each entry names who noticed what, what it told us, and its tier (all established in the data), and links to the chapter facts it supports (see SN-006 for the Einstein and Hubble entries). Rømer (1676): Io eclipses showed light takes time to travel; his speed was rough. Eddington (1920): used Aston's measurements to propose that stars shine by fusing hydrogen into helium, linked to ch02.fact.fusion; later scientists such as Bethe (1939) worked out the steps. Villard (1900): found a penetrating kind of ray from radium that passed through things that stopped the other known rays; Rutherford named them gamma rays in 1903; linked to ch03.fact.gamma. No discovery links to a chapter 10 fact yet (checked against `src/story/discoveries.ts`). | History of science; the original papers or a university astronomy course | 2026-12-01 |
| SN-043 | 10 | Further galaxies move away faster (`ch10.fact.hubble`) | established | Lemaître (1927) and Hubble (1929) found that further galaxies recede faster; today called the Hubble-Lemaître law. | Original papers; a university astronomy course | 2026-12-01 |
| SN-044 | 10 | Light is stretched as space grows: redshift (`ch10.fact.redshift`, `ch10.fact.space-stretches`) | established | Longer waves look redder. The galaxies are carried apart by growing space, not flying through it; galaxies bound by gravity, such as Andromeda, can still approach. The game's "less slide towards red means nearer" is usually true; nearby galaxies wobble. | Astronomy textbook | 2026-12-01 |
| SN-045 | 10 | The expansion rate is about 70 km/s per 3.3 million light-years (`ch10.fact.rate`) | established | The Hubble constant H0 is about 67 to 73 km/s per megaparsec (1 Mpc is about 3.3 million light-years). Different methods give slightly different values, which is an open question; the fact says so. The game uses 70 (`Z_PER_MPC`). | Planck 2018 results; distance-ladder papers | 2026-12-01 |
| SN-046 | 10 | The oldest light, about 380,000 years after the Big Bang, now reaches us as microwaves (`ch10.fact.afterglow`) | established | Light was freed at about 380,000 years; after about 13.8 billion years of stretching it is the cosmic microwave background, mapped by Planck (2018). Infrared (`ch10.fact.infrared`) is light just past red; the James Webb Space Telescope sees in infrared. | Planck 2018 results; JWST mission pages | 2026-12-01 |
| SN-047 | 10 | Ingrid is a talking light; Tachyon races light (`ch10.fact.story-light`) | what-if | Ingrid is made up and light cannot talk; nothing we know of goes faster than light. | Not a claim about the world | 2026-12-01 |
| SN-048 | 04 | hydrogen line H-alpha (Balmer) at 656.28 nm (`LINE_REFERENCES.hydrogen` in `src/core/spectralLines.ts`) | established | A hydrogen atom absorbs light at this air wavelength, so a dark line there in starlight points to hydrogen. The game uses a rounded value. | NIST Atomic Spectra Database (observed air wavelength) | 2026-12-01 |
| SN-049 | 04 | hydrogen line H-beta (Balmer) at 486.13 nm (`LINE_REFERENCES.hydrogen` in `src/core/spectralLines.ts`) | established | A hydrogen atom absorbs light at this air wavelength, so a dark line there in starlight points to hydrogen. The game uses a rounded value. | NIST Atomic Spectra Database (observed air wavelength) | 2026-12-01 |
| SN-050 | 04 | hydrogen line H-gamma (Balmer) at 434.05 nm (`LINE_REFERENCES.hydrogen` in `src/core/spectralLines.ts`) | established | A hydrogen atom absorbs light at this air wavelength, so a dark line there in starlight points to hydrogen. The game uses a rounded value. | NIST Atomic Spectra Database (observed air wavelength) | 2026-12-01 |
| SN-051 | 04 | hydrogen line H-delta (Balmer) at 410.17 nm (`LINE_REFERENCES.hydrogen` in `src/core/spectralLines.ts`) | established | A hydrogen atom absorbs light at this air wavelength, so a dark line there in starlight points to hydrogen. The game uses a rounded value. | NIST Atomic Spectra Database (observed air wavelength) | 2026-12-01 |
| SN-052 | 04 | helium line He I D3 at 587.56 nm (`LINE_REFERENCES.helium` in `src/core/spectralLines.ts`) | established | A helium atom absorbs light at this air wavelength, so a dark line there in starlight points to helium. The game uses a rounded value. | NIST Atomic Spectra Database (observed air wavelength) | 2026-12-01 |
| SN-053 | 04 | helium line He I at 501.57 nm (`LINE_REFERENCES.helium` in `src/core/spectralLines.ts`) | established | A helium atom absorbs light at this air wavelength, so a dark line there in starlight points to helium. The game uses a rounded value. | NIST Atomic Spectra Database (observed air wavelength) | 2026-12-01 |
| SN-054 | 04 | helium line He I at 447.15 nm (`LINE_REFERENCES.helium` in `src/core/spectralLines.ts`) | established | A helium atom absorbs light at this air wavelength, so a dark line there in starlight points to helium. The game uses a rounded value. | NIST Atomic Spectra Database (observed air wavelength) | 2026-12-01 |
| SN-055 | 04 | helium line He I at 402.62 nm (`LINE_REFERENCES.helium` in `src/core/spectralLines.ts`) | established | A helium atom absorbs light at this air wavelength, so a dark line there in starlight points to helium. The game uses a rounded value. | NIST Atomic Spectra Database (observed air wavelength) | 2026-12-01 |
| SN-056 | 04 | sodium line Na I at 615.42 nm (`LINE_REFERENCES.sodium` in `src/core/spectralLines.ts`) | established | A sodium atom absorbs light at this air wavelength, so a dark line there in starlight points to sodium. The game uses a rounded value. | NIST Atomic Spectra Database (observed air wavelength) | 2026-12-01 |
| SN-057 | 04 | sodium line Na I D2 at 588.995 nm (`LINE_REFERENCES.sodium` in `src/core/spectralLines.ts`) | established | A sodium atom absorbs light at this air wavelength, so a dark line there in starlight points to sodium. The game uses a rounded value. | Fraunhofer line list (Wikipedia: Fraunhofer lines), air wavelength | 2026-12-01 |
| SN-058 | 04 | sodium line Na I D1 at 589.592 nm (`LINE_REFERENCES.sodium` in `src/core/spectralLines.ts`) | established | A sodium atom absorbs light at this air wavelength, so a dark line there in starlight points to sodium. The game uses a rounded value. | Fraunhofer line list (Wikipedia: Fraunhofer lines), air wavelength | 2026-12-01 |
| SN-059 | 04 | sodium line Na I at 568.82 nm (`LINE_REFERENCES.sodium` in `src/core/spectralLines.ts`) | established | A sodium atom absorbs light at this air wavelength, so a dark line there in starlight points to sodium. The game uses a rounded value. | NIST Atomic Spectra Database (observed air wavelength) | 2026-12-01 |
| SN-060 | 04 | calcium line Ca I (blends into Fraunhofer G) at 430.77 nm (`LINE_REFERENCES.calcium` in `src/core/spectralLines.ts`) | established | A calcium atom absorbs light at this air wavelength, so a dark line there in starlight points to calcium. The game uses a rounded value. | NIST Atomic Spectra Database (observed air wavelength) | 2026-12-01 |
| SN-061 | 04 | calcium line Ca I at 422.67 nm (`LINE_REFERENCES.calcium` in `src/core/spectralLines.ts`) | established | A calcium atom absorbs light at this air wavelength, so a dark line there in starlight points to calcium. The game uses a rounded value. | NIST Atomic Spectra Database (observed air wavelength) | 2026-12-01 |
| SN-062 | 04 | calcium line Ca II H at 396.85 nm (`LINE_REFERENCES.calcium` in `src/core/spectralLines.ts`) | established | Calcium that has lost one electron (Ca II) absorbs light at this air wavelength, so a dark line there in starlight points to calcium. The game uses a rounded value. | Fraunhofer line list (Wikipedia: Fraunhofer lines), air wavelength | 2026-12-01 |
| SN-063 | 04 | calcium line Ca II K at 393.37 nm (`LINE_REFERENCES.calcium` in `src/core/spectralLines.ts`) | established | Calcium that has lost one electron (Ca II) absorbs light at this air wavelength, so a dark line there in starlight points to calcium. The game uses a rounded value. | Fraunhofer line list (Wikipedia: Fraunhofer lines), air wavelength | 2026-12-01 |
| SN-064 | 08 | Trilobite fossils: Cambrian period, 538.8 to 485.4 million years ago (`periodMya` in `src/core/fossilLayers.ts`; game age about 500 Mya) | established | This trilobite lived in the Cambrian period (538.8 to 485.4 million years ago). Trilobites lived from the Cambrian to the end of the Permian. The period dates are from the ICS chart v2023/09 and are rounded in the game. Lower rock layers are usually older. This is the oldest fossil in the game, so it goes at the bottom. | International Commission on Stratigraphy chart (stratigraphy.org), v2023/09 | 2026-12-01 |
| SN-065 | 08 | Dimetrodon fossils: Early Permian time, 298.9 to 273.01 million years ago (`periodMya` in `src/core/fossilLayers.ts`; game age about 280 Mya) | established | The period dates are from the ICS chart v2023/09 and are rounded in the game. Lower rock layers are usually older, so this fossil sits above older ones. | International Commission on Stratigraphy chart (stratigraphy.org), v2023/09 | 2026-12-01 |
| SN-066 | 08 | Stegosaurus fossils: Late Jurassic time, 161.5 to 145.0 million years ago (`periodMya` in `src/core/fossilLayers.ts`; game age about 150 Mya) | established | The period dates are from the ICS chart v2023/09 and are rounded in the game. Lower rock layers are usually older, so this fossil sits above older ones. | International Commission on Stratigraphy chart (stratigraphy.org), v2023/09 | 2026-12-01 |
| SN-067 | 08 | T. rex fossils: Late Cretaceous (Maastrichtian) time, 72.1 to 66.0 million years ago (`periodMya` in `src/core/fossilLayers.ts`; game age about 67 Mya) | established | The period dates are from the ICS chart v2023/09 and are rounded in the game. Lower rock layers are usually older, so this fossil sits above older ones. | International Commission on Stratigraphy chart (stratigraphy.org), v2023/09 | 2026-12-01 |
| SN-068 | 08 | Woolly mammoth fossils: mostly Pleistocene time (a few lasted to about 4,000 years ago), 2.58 to 0.0117 million years ago (`periodMya` in `src/core/fossilLayers.ts`; game age about 0.5 Mya) | established | The period dates are from the ICS chart v2023/09 and are rounded in the game. Lower rock layers are usually older, so this fossil sits above older ones. | International Commission on Stratigraphy chart (stratigraphy.org), v2023/09 | 2026-12-01 |
| SN-069 | 12 | No End to the Universe ending (`no-end` in `src/story/endings.ts`) | what-if | Story only. The universe may well expand forever (see SN-033, best-idea), but new stars are expected to stop forming in the very far future as gas runs out (best-idea). Present it as one possible ending, never a prediction. | Cosmology review | 2026-12-19 |

## SN-042 entries

One row per entry in `src/story/discoveries.ts` (18 entries, 1676 to 2018, in the same order), all `established`. Source for every row: History of science; the original papers or a university astronomy course. Checked: 2026-12-01.

| Entry id | Year | Who | What it showed | Linked facts | Checked |
|---|---|---|---|---|---|
| romer-light-takes-time | 1676 | Ole Rømer | Io eclipses ran late when Earth was farther from Jupiter, so light takes time to cross space. His speed was rough. | `ch04.fact.light-speed` | 2026-12-01 |
| ingenhousz-photosynthesis | 1779 | Jan Ingenhousz | Plants under water made bubbles in sunlight, not in the dark: plants use light to make oxygen (photosynthesis). | `ch06.fact.photosynthesis` | 2026-12-01 |
| herschel-infrared | 1800 | William Herschel | A thermometer past the red end of a prism's spectrum warmed up: sunlight holds light we cannot see (infrared). | `ch04.fact.spectrum` | 2026-12-01 |
| villard-gamma-rays | 1900 | Paul Villard | Radium gives a very penetrating ray; Rutherford named gamma rays in 1903. | `ch03.fact.gamma` | 2026-12-01 |
| leavitt-cepheids | 1912 | Henrietta Leavitt | Slower-pulsing Cepheid stars are brighter, which gives a distance ruler. | `ch09.fact.blunder` | 2026-12-01 |
| einstein-constant | 1917 | Albert Einstein | He added the cosmological constant to keep the universe still; the "biggest mistake" remark is reported, not certain (see SN-006). | `ch09.fact.static`, `ch09.fact.blunder` | 2026-12-01 |
| eddington-star-fusion | 1920 | Arthur Eddington | Four hydrogen atoms weigh a little more than one helium atom, so stars may shine by fusion; Bethe worked out the steps in 1939. | `ch02.fact.fusion` | 2026-12-01 |
| payne-hydrogen | 1925 | Cecilia Payne | Starlight shows stars are mostly hydrogen, with some helium. | `ch02.fact.fusion` | 2026-12-01 |
| lemaitre-hubble-expansion | 1929 | Georges Lemaître and Edwin Hubble | Lemaître worked out stretching space in 1927; Hubble showed farther galaxies recede faster in 1929 (see SN-006). | `ch09.fact.blunder` | 2026-12-01 |
| zwicky-rubin-dark-matter | 1933 | Fritz Zwicky and Vera Rubin | Galaxy groups (1933) and galaxy edges (1970s) move too fast: there is more mass than we see, called dark matter, of unknown make-up. | `ch11.fact.dark-matter` | 2026-12-01 |
| bethe-fusion | 1939 | Hans Bethe | Worked out the steps that fuse hydrogen into helium in a star's core. | `ch02.fact.fusion`, `ch03.fact.gamma` | 2026-12-01 |
| patterson-earth-age | 1956 | Clair Patterson | Lead in a meteorite gives Earth an age of about 4.5 billion years (rounded). | `ch07.fact.sun` | 2026-12-01 |
| penzias-wilson-cmb | 1965 | Arno Penzias and Robert Wilson | A faint hiss from every direction was the cosmic microwave background, a clue for the Big Bang. | `ch01.fact.big-bang` | 2026-12-01 |
| alvarez-iridium | 1980 | Luis and Walter Alvarez and their team | An iridium-rich clay layer 66 million years old points to a space-rock impact that helped end the dinosaurs. | `ch08.fact.extinctions` | 2026-12-01 |
| mayor-queloz-planet | 1995 | Michel Mayor and Didier Queloz | A wobbling Sun-like star showed the first planet found around such a star outside the Solar System. | `ch05.fact.zone` | 2026-12-01 |
| supernova-acceleration | 1998 | Saul Perlmutter, Brian Schmidt and Adam Riess | Dim far supernovae show the expansion is speeding up; dark energy is the name, its nature unknown. | `ch11.fact.dark-energy`, `ch09.fact.dark` | 2026-12-01 |
| ligo-waves | 2015 | LIGO scientists | Two merging black holes made a tiny ripple in space: gravitational waves, predicted in 1916. | `ch09.fact.relativity` | 2026-12-01 |
| planck-mix | 2018 | The Planck satellite team | Early-universe glow maps give about 5% ordinary matter, 27% dark matter, 68% dark energy (rounded). | `ch11.fact.shares` | 2026-12-01 |

## Open items

| Item | Detail |
|---|---|
| Chapter 10 | Approved by the owner (2026-12-17); story T-0040, rows SN-043 to SN-047 below; `science-fact-checker` verdict: pass (2026-12-01). |
| Chapter 8 mammals | README gives no dates for mammals or humans beyond SN-004 and SN-005. Add rows when the story is rewritten. |
| Fixing the story text | Tracked in T-0041. When text changes, update the row and keep its id. |
| `science-fact-checker` | Verdict pending on all rows. Record it here when run. |
| Data link | `noteId` on each fact in `src/story` `(planned)`. |
