# Asset list

> Status: no final art exists yet, so every row is `(planned)`; procedural stand-ins for the cast and props are built in code, not files (see `src/three/cast/castLooks.ts` and `src/three/assets/propLooks.ts`). Style rules: [STYLE-BIBLE.md](STYLE-BIBLE.md).

Scope: one row per art asset per chapter, matched to the real chapter files in `src/story/chapters/` and the cast in [../story/CAST.md](../story/CAST.md). Rules for how each looks: [STYLE-BIBLE.md](STYLE-BIBLE.md). Pipeline, routes and budgets: [GPU-ART.md](GPU-ART.md).

Routes: P = procedural (code, no file), F = face sheet (AI concept, hand-cleaned 2D sheet on a procedural body), M = image-to-3D mesh plus baked sprites, S = sprite only.
Tier (for files under `public/assets/3d/`, planned): hero (5,000 triangles or fewer, 1024 px texture) or prop (2,000 or fewer, 512 px); `-` for procedural and face sheets. Budgets are in GPU-ART.md section 4.

## Cast

| Asset | Chapters | Route | Tier | Frames or expressions | Status |
|---|---|---|---|---|---|
| Tachyon (Terry) | ch01 to ch09, ch11, ch12 | P + F | - | watching, smiling, screaming, sad, determined (5) | (planned) |
| Girl Tachyon / Tera | ch01, ch12 | P + F | - | smiling, shy blush, playful wink (3) | (planned) |
| Harry the Hydrogen | ch02, ch03 | P + F | - | happy, excited "coming through" (2) | (planned) |
| Helen the Hydrogen | ch02, ch03 | P + F | - | happy, cheering (2) | (planned) |
| Harry bow tie | ch02, ch03 | M | prop | one static render | (planned) |
| Helen veil | ch02, ch03 | M or S | prop | one static render | (planned) |
| Garry the Gamma Ray (violet) | ch03 | P + F | - | newborn, determined, teasing (3) | (planned) |
| Garry as green light | ch04 to ch06 | P + F | - | same 3, green variant plus a wave trail | (planned) |
| Molly the mammal | ch08 | M | hero | idle, walk, jump, carrying acorn (about 8 frames) | (planned) |
| Stylised scientist (not Einstein) | ch09 | F or M | hero | content, puzzled (2) | (planned) |
| Ingrid the Infrared | ch10 | P + F | - | - | ready (ch10 approved) |

Ch03 and ch04 to ch06 appearances follow the "Who appears where" table in CAST.md; ch03 also shows the wedding from ch02, so Harry and Helen reappear there as in the story beat `ch03.wedding`.

## Per chapter

| Chapter | Asset | Route | Tier | Frames or expressions | Status |
|---|---|---|---|---|---|
| ch01-she-said-yes | Big Bang set piece (fade, never a hard flash) | P | - | slow fade, at most 3 flashes a second | (planned) |
| ch01-she-said-yes | Hot clumps | P | - | lumpy orange blobs with a soft warm glow (drawn in Phaser by `drawClump`) | (planned) |
| ch01-she-said-yes | Star field | P | - | no file | (planned) |
| ch02-lost-and-alone | Harry and Helen (see Cast) | P + F | - | see Cast | (planned) |
| ch02-lost-and-alone | Fusion flash (Harry and Helen merge) | P | - | soft glow, slow | (planned) |
| ch03-birth-of-gamma-ray | Star core backdrop | P | - | shader | (planned) |
| ch03-birth-of-gamma-ray | Moving platforms with a window | P | - | Phaser graphics | (planned) |
| ch04-escape-into-the-vacuum | Particle crowd (colour-pick) | P | - | dots with a shape cue as well as colour | (planned) |
| ch04-escape-into-the-vacuum | Garry green (see Cast) | P + F | - | see Cast | (planned) |
| ch05-goldilocks-zone | Star and planets | P | - | `PlanetStage`-style | (planned) |
| ch05-goldilocks-zone | Heat and cold band (zone-hold) | P | - | gradient, no saturated red | (planned) |
| ch06-circle-of-life | Donum (planet) | P | - | `PlanetStage`-style | (planned) |
| ch06-circle-of-life | Donum plants (2 or 3 low plants) | M | prop | one render each | (planned) |
| ch06-circle-of-life | Donum's star, supernova and white dwarf | P | - | gentle glow, no strobe | (planned) |
| ch06-circle-of-life | Black hole | P | - | shader: dark disc, lensing ring, accretion glow | (planned) |
| ch07-a-planet-called-earth | Sun | P | - | shader | (planned) |
| ch07-a-planet-called-earth | Earth | P | - | `PlanetStage`-style | (planned) |
| ch08-dinosaurs-to-mammals | Molly (see Cast) | M | hero | see Cast | (planned) |
| ch08-dinosaurs-to-mammals | Acorn | M | prop | one render; first smoke-test asset (T-0119) | (planned) |
| ch08-dinosaurs-to-mammals | Acorn tree | M or S | hero | one render | (planned) |
| ch08-dinosaurs-to-mammals | Molly's burrow (grassy mound, round wooden door, lit window) | P | - | still; drawn in code (`propLooks.ts`) | (planned) |
| ch08-dinosaurs-to-mammals | Dinosaurs, 3 kinds (a big meat-eater, a horned plant-eater, a small feathered one), Late Cretaceous only | M | hero | idle, walk (2 each) | (planned) |
| ch09-smartest-man | Stylised scientist (see Cast) | F or M | hero | see Cast | (planned) |
| ch09-smartest-man | Gravity and expansion mixer art | S | - | two icons; labels are DOM text | (planned) |
| ch10-the-runaway-galaxies | Approved chapter (T-0040 closed, owner 2026-12-17); art not yet made | - | - | - | ready (ch10 approved) |
| ch11-war-within-the-universe | Asteroids and furthest star | P | - | noise-displaced icosahedra, 3 variants | (planned) |
| ch12-you-found-me | Wormhole | P | - | shader tunnel | (planned) |
| ch12-you-found-me | Heart shape over the wormhole | S | - | line art, one sprite | (planned) |
| ch12-you-found-me | Cosmic string | P | - | glowing web: one bright line and thin branches, still; drawn in code (`propLooks.ts`) | (planned) |
| ch12-you-found-me | Tera (see Cast) | P + F | - | see Cast | (planned) |

## Science notes for the checker

- Dinosaurs: all three kinds must be from the Late Cretaceous (the era ending about 66 million years ago, as in the ch08 fact text). Feathers only where the fossil evidence supports them (the small one); do not put full feather coats on the big meat-eater without a source. Early mammals are small and lived alongside them. `science-fact-checker` has not yet reviewed these rows (acceptance item, to be recorded in the ticket).
- Planets and black hole shapes follow the tagged facts in the chapter files; they do not add new facts.
