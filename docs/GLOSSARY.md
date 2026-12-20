# Glossary

Scope: project terms and the science words used in the story, in plain language for ages 9-13. Source of truth: this repo and `SCIENCE-NOTES.md`. Status: current for terms that exist in `../README.md`, `../CLAUDE.md` and `../tickets/README.md`; a term marked `(planned)` would name code that is not built yet.

## Project terms

| Term | Meaning |
|---|---|
| Chapter | One of 12 story slots. Id is `chNN-slug`, stable. See [story/CHAPTERS.md](story/CHAPTERS.md). |
| Mission | What the player must achieve in a chapter. |
| Mini-game | The playable part of a chapter. One of fourteen families (plus a placeholder). |
| Family | A shared mini-game mechanic, e.g. dodge or tap-sync. See `MiniGameFamily` in `src/story/types.ts`. |
| Beat | One step of story text before or after a mini-game. |
| Director | `src/game/Director.ts`. Runs the flow and starts or stops chapter scenes. |
| `MiniGameScene` | Base for every mini-game. Reports through a shared contract. Source: `src/game/minigames/MiniGameScene.ts`. |
| ThreeHost | Owns the one WebGL renderer and the back canvas. Source: `src/three/ThreeHost.ts`. |
| ThreeStage | The 3D content of one scene. Source: `src/three/ThreeStage.ts`. |
| Tier | Confidence label on a fact: established, best-idea or what-if. |
| Row id | `SN-NNN` id of a claim in [SCIENCE-NOTES.md](SCIENCE-NOTES.md). |
| Ticket | A file in `tickets/` describing one unit of work. |
| Worktree | A separate checkout in `.claude/worktrees/<slug>` where a builder works. |
| Gate | `corepack pnpm gate`. The full check that must pass before a push. Defined in `package.json`. |
| Try it easier / gentle | A button offered after a miss. It switches the rest of the run to `gentle` difficulty and retries. Sources: `src/game/minigames/attemptPanel.ts`, `MiniGameScene.tryEasier` in `src/game/minigames/MiniGameScene.ts`. |
| Fact book | The panel listing the science facts a child has met, by chapter. Sources: `src/game/ui/FactBookPanel.ts`, `src/core/factBook.ts`. |
| Word book | The panel of science words learned. Source: `src/game/ui/WordBookPanel.ts`. |
| Discoveries | The panel of story discoveries found so far. Sources: `src/game/ui/DiscoveriesPanel.ts`, `src/story/discoveries.ts`. |
| Cosmic calendar | The 13.8 billion years squeezed into one year, with dated entries. Sources: `src/game/ui/CosmicCalendarPanel.ts`, `src/core/cosmicCalendar.ts`. |
| Legacy | The libGDX prototype in `legacy/`. Reference only. |

## Science terms

| Term | Plain meaning | Chapter |
|---|---|---|
| Big Bang | The hot, dense start of the universe about 13.8 billion years ago. | 01 |
| Planck time | A tiny span, about 5 x 10^-44 seconds. | 01 |
| Singularity | A point where our equations stop working. | 01 |
| Tachyon | A hypothetical particle faster than light. Never seen. | all |
| Nuclear fusion | Small nuclei joining to make bigger ones and release energy. | 02 |
| Star | A huge ball of gas that shines by fusion. | 02 |
| Gamma ray | Light with the most energy and shortest wavelength. | 03 |
| Photon | A packet of light. | 04 |
| Wavelength | The distance between wave peaks. Sets the colour of light. | 04 |
| Visible spectrum | The colours we can see, red to violet. | 04 |
| Goldilocks zone | Habitable zone: not too hot, not too cold for liquid water. | 05 |
| Photosynthesis | How plants turn light into food. | 06 |
| Supernova | The explosion of a very heavy star. | 06 |
| White dwarf | The small, hot core left by a Sun-like star. | 06 |
| Black hole | A place where gravity is so strong nothing escapes. | 06 |
| Event horizon | The edge of a black hole, the point of no return. | 06 |
| Momentum | Mass times speed. How hard something is to stop. | 07 |
| Mass extinction | A time when many species die out. Five are known. | 08 |
| Mammal | A warm-blooded animal that feeds its young milk. | 08 |
| Special relativity | Einstein's 1905 theory of space, time and light. | 09 |
| E=mc2 | Mass and energy are two forms of the same thing. | 09 |
| Cosmological constant | A term Einstein added to his equations. A candidate for dark energy. | 09 |
| Dark matter | Unseen matter that adds gravity. About 27% of the universe. | 09, 11 |
| Dark energy | Whatever speeds up the expansion. About 68% of the universe. | 09, 11 |
| Ordinary matter | Atoms: stars, planets and us. About 5%. | 09 |
| Big Crunch | A guess that the universe falls back together. | 11 |
| Big Freeze | A guess that the universe expands forever and gets cold. | 11 |
| Big Rip | A guess that expansion tears everything apart. | 11 |
| Redshift | Light from far galaxies stretched to longer wavelengths. | 10 |
| Infrared | Light just past red that our eyes cannot see. | 10 |
| Cosmic microwave background | The oldest light, now stretched to microwaves. | 10 |
| Phase transition | A sudden change of state, like water to ice. | 12 |
| Cosmic string | A hypothetical thin line of energy from the early universe. | 12 |
| Wormhole | A hypothetical tunnel through space. Never seen. | 12 |
| Habitable zone | The ring around a star where a planet could have liquid water. Also called the Goldilocks zone. | 05 |
| Planet | A big round world that circles a star. | 05, 06, 07 |
| Solar system | A star and everything that circles it. | 06, 07 |
| Dinosaur | A group of animals that lived for more than 150 million years. Birds are living dinosaurs. | 08 |
| Asteroid | A rocky or metal lump left over from when the planets formed. A big one hit Earth about 66 million years ago. | 08 |
| Species | One kind of living thing. Its members can have young together, and those young can have young too. | 08 |
| Homo sapiens | Our species: modern humans. | 08 |
| Vacuum | A space with almost nothing in it. Outer space is almost, but not completely, empty. | 04 |
| Speed of light | How fast light travels: about 300,000 km every second. | 04 |
| Light-year | A distance, not a time: how far light travels in one year. | 04, 10 |
| Gravity | The pull between everything that has mass. It keeps us on the ground and holds galaxies together. | 09, 10, 11 |
| Fossil | The preserved remains or traces of a living thing from long ago, often found in rock. | 08 |
| General relativity | Einstein's idea that mass and energy curve space and time, and this curving is gravity. | 09 |
| Electric current | Electricity flowing along a wire. | 09 |
| Magnetic field | The invisible push and pull around a magnet. Outside the magnet, it points from N to S. | 09 |
| Force | A push or a pull. | 09 |
| Expanding universe | Space is stretching, so faraway galaxies keep moving further apart. | 09, 10, 11 |
| Nanometre | A billionth of a metre. Waves of light we can see are a few hundred nanometres long. | 04, 10 |
| Entanglement | Two tiny particles linked so that measuring one tells you what the other will show, even when they are far apart. | 01 |
| Cosmic web | Huge threads and sheets of galaxies with giant, nearly empty gaps between them. Dark matter may have built it. Best idea. | 09 |
| Gravitational wave | A ripple in space and time made by huge events, like two black holes crashing together. First detected in 2015. | 12 |
