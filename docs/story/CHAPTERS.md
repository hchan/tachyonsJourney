# Chapters

Scope: the 12 chapter slots of Tachyon's Journey: stable id, display number, era, mission, game, science topic, cast, mini-game family. Source: README.md (story spec), `src/story/chapters/` (data on this branch). Status: all 12 chapters are built and wired (story beats, fact cards, mini-game and art in data); chapter 10 was approved by the owner on 2026-12-17 and chapters 1-9, 11 and 12 on 2026-12-19 (status `approved` in data for all 12).

Ids use the format `chNN-slug`, where NN is the display number in README. Ids are stable and never reused. Display numbers come from registry order (`src/story/chapters/index.ts`), so they can change if chapters are reordered; the id does not.

Mini-game families: dodge, tap-sync, platformer, zone-hold, colour-pick, timing-ring, ratio-mixer, follow-string, redshift-sort, spin-pair, merge-chain, line-match, layer-sort, force-push. A mechanic used by several chapters repeats the family.

| Id | Title | Era / time | Mission | Game | Science topic | Cast | Family | Status | Art (backdrop; cast ids) |
|---|---|---|---|---|---|---|---|---|---|
| `ch01-she-said-yes` | She Said Yes | The very start of the universe | Keep the Girl Tachyon in range | Spin game in the singularity, then dodge the hot clumps while keeping up with her | Big Bang, singularity, linked spins | Tachyon, Girl Tachyon | spin-pair, dodge | built and wired; approved by the owner 2026-12-19 | `bigbang-glow`; `tachyon`, `tera` |
| `ch02-lost-and-alone` | Lost and All Alone | 200 million years after the Big Bang | Help Harry and Helen fuse at their wedding | Tap slow Harry first, then Helen a moment later, so they meet in the middle | Nuclear fusion, birth of stars | Tachyon, Harry, Helen | tap-sync, merge-chain | built and wired; approved by the owner 2026-12-19 | `nebula`; `tachyon`, `harry`, `helen` |
| `ch03-birth-of-gamma-ray` | The Birth of a Big Green ... I Mean Gamma Ray | A younger star, billions of years after the first ones | Help Garry escape home and into the vacuum | Jump upwards through a window in each moving platform | Gamma rays, energy of fusion | Tachyon, Garry | platformer | built and wired; approved by the owner 2026-12-19 | `star-core`; `tachyon`, `garry` |
| `ch04-escape-into-the-vacuum` | The Escape into the Vacuum of the Universe | A younger star, billions of years after the first ones | Find Garry among the escaped particles | Pick Garry out by his colour: green | Photon energy, visible spectrum | Tachyon, Garry | colour-pick, line-match | built and wired; approved by the owner 2026-12-19 | `galaxies`; `tachyon`, `garry-green` |
| `ch05-goldilocks-zone` | The Goldilocks Zone | Early stars and planets | Find a planet in the Goldilocks Zone | Move left and right between the heat of the star and the cold of space (zone mode `hold`) | Habitable zone, liquid water | Tachyon, Garry | zone-hold | built and wired; approved by the owner 2026-12-19 | `galaxies`; `tachyon`, `garry-green` |
| `ch06-circle-of-life` | The circle of life | About 3 billion years in the Donum system | Swing away before the black hole's horizon | Tap when Tachyon is as far out as his oval path goes, to swing free | Photosynthesis, supernova, black holes, escape speed | Tachyon, Garry, Donum | timing-ring | built and wired; approved by the owner 2026-12-19 | `planet`; `tachyon`, `garry-green` |
| `ch07-a-planet-called-earth` | A planet called Earth | Early Solar System | Push Earth into the Goldilocks Zone | Drag back and let go to nudge Earth with Tachyon's momentum (zone mode `push`) | Momentum, habitable zone | Tachyon | zone-hold | built and wired; approved by the owner 2026-12-19 | `galaxies`; `tachyon` |
| `ch08-dinosaurs-to-mammals` | From dinosaurs to mammals | Earth, dinosaurs to early mammals | Help Molly carry an acorn from the acorn tree to her home | Jumping game | Extinctions, evolution, mammals | Tachyon, Molly | platformer, layer-sort | built and wired; approved by the owner 2026-12-19 | `planet`; `tachyon` (Molly has no cast id yet) |
| `ch09-smartest-man` | One of Earth's greatest scientists | Late 1800s to 1930s, Earth | Mix pull and push to match the real universe: 2 parts dark matter for every 5 parts dark energy. | Mix 2 dark matter for every 5 dark energy, then press Mix it (2 : 5) | Relativity, E=mc2, expanding universe, dark matter and dark energy | Tachyon, Einstein | ratio-mixer, force-push | built and wired; approved by the owner 2026-12-19 | `planet`; `tachyon` (Einstein has no cast id yet) |
| `ch10-the-runaway-galaxies` | The Runaway Galaxies | 1920s on Earth, and light from far galaxies | Help Ingrid line up the galaxies, from nearest to furthest | Redshift Ruler (scene `minigame-redshift`): drag galaxy cards, or tap one and use Left and Right, nearest first, then Check; bonus replay `ch10.redshift` | Redshift, expanding universe, Hubble-Lemaître law, infrared light, cosmic microwave background | Tachyon, Ingrid the Infrared (first appears in ch10) | redshift-sort | built and wired; approved by the owner 2026-12-17 (T-0040) | `redshift-field`; `tachyon`, `ingrid` |
| `ch11-war-within-the-universe` | The War Within The Universe | Earth year 1998 onward | Help Tachyon reach a very distant star and see what is beyond | Steer past asteroids to the distant star | Dark matter, dark energy, how the universe might end | Tachyon | dodge | built and wired; approved by the owner 2026-12-19 | `galaxies`; `tachyon` |
| `ch12-you-found-me` | You Found Me | An unimaginably long time later | Follow the string to whoever is answering | Follow the glowing string past every friend met, then the reunion, then the wormhole set piece | Phase transition, cosmic strings, wormholes | Tachyon, Girl Tachyon (Tera), wormhole | follow-string | built and wired; approved by the owner 2026-12-19 | `wormhole`; `tachyon`, `tera` |

## Mini-game families in use

| Family | Chapters | Idea (README) |
|---|---|---|
| spin-pair | ch01 | Watch the Girl Tachyon's spins, then answer with opposite spins (before the Big Bang) |
| dodge | ch01, ch11 | Steer past hazards toward a goal: hot clumps in ch01, asteroids in ch11 |
| tap-sync | ch02 | Tap two things at about the same time |
| merge-chain | ch02 (`ch02.kitchen`) | Pick a tile, then a tile beside it, to fuse them (extra game) |
| platformer | ch03, ch08 | Jump through moving gaps; carry an acorn |
| layer-sort | ch08 (`ch08.fossils`) | Match each fossil card to its rock layer, oldest at the bottom (extra game) |
| colour-pick | ch04 | Pick the green particle by colour |
| line-match | ch04 (`ch04.barcode`) | Pick the elements that make the dark lines in a star's light (extra game) |
| zone-hold | ch05, ch07 | Stay in (`hold`, ch05) or push Earth into (`push`, ch07) the habitable band |
| timing-ring | ch06 | Tap at the right point on an orbit |
| ratio-mixer | ch09 | Mix dark matter and dark energy to 2 : 5 |
| force-push | ch09 (`ch09.force`) | Pick which way a magnet pushes a wire (extra game) |
| follow-string | ch12 | Follow a string through the journey history |
| redshift-sort | ch10 | Sort galaxies from nearest to furthest by how far their light has slid towards red |

Each family is one shared `MiniGameScene` implementation in `src/game/minigames`, configured per chapter in data.

## Chapter quotes

The one-line `quote` each chapter carries in data (T-1559, T-1560).

| Chapter | Quote |
|---|---|
| ch01 | Every journey starts with one spin. |
| ch02 | Mistakes can be forgiven. Keep your heart, and you keep hope. |
| ch03 | Even light has to find its way out. |
| ch04 | Look closely: every colour tells a story. |
| ch05 | Not too hot, not too cold: just right. |
| ch06 | Every ending feeds a new beginning. |
| ch07 | A small push can change a whole world. |
| ch08 | Small and furry can still go far. |
| ch09 | Even a great mind can change its mind. |
| ch10 | The further the light, the older the story. |
| ch11 | Not knowing is where discovery begins. |
| ch12 | No one stays lost for good. Someone is always searching. |

## How-to-play text

The `howToPlay` string each chapter shows before its mini-game (data in `src/story/chapters/`). Ch03, ch05 and ch12 quote the text from T-0578.

| Chapter | howToPlay |
|---|---|
| ch01 (spin round) | Watch her spins, then make yours with the arrow keys or buttons. |
| ch01 (dodge round) | Dodge the hot, glowing clumps to keep up with her. Steer with the arrow keys, or drag with your finger. |
| ch02 (kitchen) | Pick a tile, then pick a tile beside it to fuse them. Tap or click, or use the arrow keys to move and Enter to pick. Esc puts a tile back. |
| ch02 | Fusing squeezes two atom centres into one, so Harry and Helen must meet in the middle. Harry is slower: tap him (or press H) first, then Helen (or press L). |
| ch03 | Help Garry jump up through the window in each moving platform. Move with the arrow keys and jump with Space, or use the on-screen buttons. |
| ch04 | Pick Garry out by his colour: green. Click or tap him, or press his number key. Garry is also the only star-shaped particle. |
| ch04 (barcode) | Each star shows dark lines in its light. Pick the elements (kinds of atom) that make those lines, with a click, a tap or keys 1 to 4. Then press Check or Enter. |
| ch05 | Move left and right to stay in the just-right zone, not too hot and not too cold. Hold the left or right arrow key, or press the on-screen buttons. |
| ch06 | In this game, Tachyon circles on an oval path. When he is on the lit path at the far end, tap or press Space; three good taps set him free! |
| ch07 | Heavy, fast things push hard. Scientists call this momentum, the oomph of something moving. Drag back and let go to nudge Earth. Or pick a strength with the arrow keys, then press Space or Shoot. |
| ch08 | Carry the acorn home. Arrow keys move, Space jumps. On a touch screen, tap the buttons. |
| ch08 (fossils) | Pick a fossil card, then pick its rock layer, with the oldest at the bottom. Tap or click, or use the arrow keys to move and Enter to pick. |
| ch09 | Add 2 dark matter for every 5 dark energy, then tap Mix it. Keys: M adds dark matter and N takes one away, E adds dark energy and R takes one away, Enter mixes. |
| ch09 (force) | Look at the wire and the magnet, then pick the way the wire gets pushed. Tap or click a button, or use the keys 1 to 6 and Enter. |
| ch10 | Ingrid says: smaller slide towards red (or infrared) usually means nearer. Drag cards, or press Move left or Move right. Nearest goes left; press Check. |
| ch10 (bonus replay) | Ingrid says: space stretches, so far light arrives redder. Drag a card, or press Move left or Move right. Nearest goes left; press Check. |
| ch11 | Steer past the asteroids until you reach the distant star. Use the arrow keys, or drag with your finger. |
| ch12 | Follow the glowing string past every friend Tachyon met. Hold the up or down arrow key, or touch and drag. |

## Notes

- Chapter 10 was written by delegation (T-0040) and approved by the owner as is on 2026-12-17. README has a "Chapter 10 - The Runaway Galaxies" section summarising it. Ingrid the Infrared, announced in the README intro, first appears here. The bonus replay is `ch10.redshift`.
- `ch12-you-found-me` ends in the fate choice; Phase Transition is the default ending.
- Five endings exist as written data in `src/story/endings.ts`: Big Freeze, Big Crunch, Big Rip, Phase Transition (default), No End to the Universe. See [ENDINGS.md](ENDINGS.md). TODO.txt still lists only three (Big Crunch, Big Rip, Big Freeze).
- Chapter 11 as written ends with the question of how the universe might end; the in-game choice that picks an ending exists (`EndingChoiceScene`, T-0445).
- Art ids come from `BACKDROP_IDS` in `src/three/stages/backdrops.ts` and `CAST_IDS` in `src/three/cast/castLooks.ts`. Molly and Einstein have no cast id yet, so ch08 and ch09 show Tachyon alone.
- Earlier science errors in the story text (T-0041) have been fixed and are no longer listed here. Science claims carry a tag (established, best-idea or what-if) in the chapter data.
