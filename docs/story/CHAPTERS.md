# Chapters

Scope: the 12 chapter slots of Tachyon's Journey: stable id, display number, era, mission, game, science topic, cast, mini-game family. Source: README.md (story spec), TODO.txt. Status: only README text exists; no chapter is built in the Phaser rewrite yet, so every game is `(planned)`.

Ids use the format `chNN-slug`, where NN is the display number in README. Ids are stable and never reused. Display numbers come from registry order (`src/story/chapters/index.ts`), so they can change if chapters are reordered; the id does not.

Mini-game families: dodge, tap-sync, platformer, zone-hold, colour-pick, timing-ring, ratio-mixer, follow-string. A mechanic used by several chapters repeats the family.

| Id | Title | Era / time | Mission | Game | Science topic | Cast | Family | Status |
|---|---|---|---|---|---|---|---|---|
| `ch01-she-said-yes` | She said Yes | One Planck time after the Big Bang | Keep the Girl Tachyon in range | Spin game in the singularity, then dodge the hot clumps while keeping up with her | Big Bang, singularity, linked spins | Tachyon, Girl Tachyon | spin-pair, dodge | README text exists / game planned |
| `ch02-lost-and-alone` | Lost and all alone | 200 million years after the Big Bang | Help Harry and Helen fuse | Tap both hydrogens (Harry from north, Helen from west) at about the same time so they collide in the centre | Nuclear fusion, birth of stars | Tachyon, Harry, Helen | tap-sync | README text exists / game planned |
| `ch03-birth-of-gamma-ray` | The birth of the Incredible Hulk ... I mean Gamma Ray | Inside the first star | Help Garry escape home into the vacuum | Jump upwards through a window in each moving platform | Gamma rays, energy of fusion | Tachyon, Garry | platformer | README text exists / game planned |
| `ch04-escape-into-the-vacuum` | The Escape into the Vacuum of the Universe | 250 million years after the Big Bang | Find Garry among the escaped particles | Identify Garry by his wavelength (green) | Photon energy, visible spectrum | Tachyon, Garry | colour-pick | README text exists / game planned |
| `ch05-goldilocks-zone` | The Goldilocks Zone | Early stars and planets | Find a planet in the Goldilocks Zone | Move left and right between the heat of the sun and the cold of space | Habitable zone, liquid water | Tachyon, Garry | zone-hold | README text exists / game planned |
| `ch06-circle-of-life` | The circle of life | About 3 billion years in the Donum system | Escape the horizon of the black hole | Tap at the furthest point of the ellipse to break free | Photosynthesis, supernova, black holes, escape speed | Tachyon, Garry, Donum | timing-ring | README text exists / game planned |
| `ch07-a-planet-called-earth` | A planet called Earth | Early Solar System (Milky Way, Sun) | Push Earth into the Goldilocks Zone | Use Tachyon's momentum to push Earth into the zone | Momentum, habitable zone | Tachyon | zone-hold (tentative; README gives no mechanic) | README text exists / game planned |
| `ch08-dinosaurs-to-mammals` | From Dinosaurs to mammals | Earth, dinosaurs to early mammals | Carry an acorn from the Acorn tree to her home | Jumping game | Extinctions, evolution, mammals | Tachyon, Molly | platformer | README text exists / game planned |
| `ch09-smartest-man` | The smartest man in Earth's History | Early 20th century Earth | Add a Mysterious Force of Gravity and one of Expansion until Einstein is content | Mix a 5 : 14 ratio of gravity to expansion | Relativity, E=mc2, expanding universe, dark matter and dark energy | Tachyon, Einstein | ratio-mixer | README text exists / game planned |
| `ch10-the-runaway-galaxies` | The Runaway Galaxies (working title) | Not decided | Not decided | Not decided | Hubble, redshift, expanding universe | Ingrid the Infrared | not decided | planned: missing from README; draft concept "The Runaway Galaxies" (Hubble, redshift, Ingrid the Infrared) awaiting owner approval, tracked in T-0040 |
| `ch11-war-within-the-universe` | The War Within The Universe - Dark Matter vs Dark Energy | Earth year 2015 onward | Reach the furthest star and see what is beyond | Navigate past asteroids to the furthest star | Dark matter, dark energy, Big Crunch, Big Freeze | Tachyon | dodge | README text exists / game planned |
| `ch12-you-found-me` | You Found Me | Many centillion years later | Follow the string | Progress through a summary of all friends met (a history of the journey) | Phase transition, cosmic strings, wormholes | Tachyon, Girl Tachyon (Tera), wormhole | follow-string | README text exists / game planned |

## Mini-game families in use

| Family | Chapters | Idea (README) |
|---|---|---|
| spin-pair | ch01 | Watch the Girl Tachyon's spins, then answer with opposite spins (before the Big Bang) |
| dodge | ch01, ch11 | Steer past asteroids toward a goal |
| tap-sync | ch02 | Tap two things at about the same time |
| platformer | ch03, ch08 | Jump through moving gaps; carry an acorn |
| colour-pick | ch04 | Pick the green particle by wavelength |
| zone-hold | ch05, ch07 | Stay in or push into the habitable band |
| timing-ring | ch06 | Tap at the right point on an orbit |
| ratio-mixer | ch09 | Mix two forces to a target ratio |
| follow-string | ch12 | Follow a string through the journey history |

Each family is one shared `MiniGameScene` implementation `(planned)`, configured per chapter in data.

## Notes

- README skips chapter 10 (it goes from Chapter 9 to Chapter 11). The `ch10` row above is a placeholder: Ingrid the Infrared is announced in the README intro but never appears. The registry keeps chapter 10 as a typed placeholder until the owner approves the story (T-0040).
- `ch12-you-found-me` is the canonical ending: the Phase Transition ending.
- Five endings are planned: Big Freeze, Big Crunch, Big Rip, Phase Transition (canonical), No End to the Universe. They come from the README TODO (player choices decide how the universe ends) and are described elsewhere (planned doc `docs/story/ENDINGS.md`). TODO.txt still lists only three (Big Crunch, Big Rip, Big Freeze).
- Chapter 11 as written concludes with the Big Freeze; the choice mechanic is `(planned)`.
- The story text still contains science errors, tracked in T-0041. They are not fixed here. Topics:
  - photon escape time
  - black hole from a Sun-like star
  - Homo erectus
  - extinction count
  - Einstein and the cosmological constant
  - dark matter and energy shares
  - the 2015 "war" wording
  - absolute zero and the centre of the universe
