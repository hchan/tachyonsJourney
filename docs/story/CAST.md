# Cast

Scope: characters, places and objects of Tachyon's Journey. Source: README.md quotes; art checked by listing `legacy/gimp` and `legacy/android/assets/img/spritemap`. Status: README text exists; the rewrite has simple orb looks for eight cast ids in `src/three/cast/castLooks.ts` (`tachyon`, `tera`, `harry`, `helen`, `garry`, `garry-green`, `ingrid`, `molly`); every other character has no cast id yet and no art `(planned)`. Chapter ids are in [CHAPTERS.md](CHAPTERS.md).

## Characters

| Name | Role | Chapters | Personality and voice (README) | Existing art |
|---|---|---|---|---|
| Tachyon (later named Terry) | Protagonist, a faster-than-light particle with no rest mass but lots of momentum; curious and optimistic, wants to make the universe a better place | all (ch01 to ch12) | "Hi, fancy meeting you here"; "Star, what's that?"; "Congratulations Garry!"; "Yes ... YES". Friendly, easily moved, hopeful, sad when alone. Named Terry by Tera at the end of ch12 ("I don't have one ...") | Legacy sprite strips `tachyonWatching.png`, `tachyonScreaming.png` (`legacy/android/assets/img/spritemap`); GIMP sources `tachyonWatching.xcf`, `tachyonScreaming.xcf`, `tachyonScreamingSingle.xcf`, `tachyonSmiling.xcf` (`legacy/gimp/sprites`); sound `tachyonScreaming.ogg`. Rewrite art `(planned)` |
| Girl Tachyon / Tera | Tachyon's love interest; lost in the Big Bang, waits at the centre where it started | ch01, ch12 | "Yeah, its cozy in here (blush)"; "Yes ... (a bit reluctantly). *YES*"; "Hey you!!"; "No silly ... its a worm hole"; "try not to get lost this time". Shy, then playful and teasing; named Tera in ch12 | None found (no separate sprite in `legacy/gimp`). `(planned)` |
| Harry the Hydrogen | Groom; hydrogen particle, starts at the north in the ch02 game | ch02 | "Coming through!"; "We're getting married!"; "Come along, we'll show you". Excited, welcoming | Legacy code only (`HydrogenSprite.java`, `HydrogenPairSprite.java`); no image asset. Rewrite art `(planned)` |
| Helen the Hydrogen | Bride; hydrogen particle, starts at the west in the ch02 game | ch02 | "Yipeeee!". Cheerful | As Harry. `(planned)` |
| Garry the Gamma Ray / Green Light | Newborn from fusion, "just another kid" with a lot of energy; becomes green light; gives his energy to Donum's plants | ch03, ch04, ch05, ch06 | "Thanks, I didn't think it was going to be that tough!"; "Try to keep keep up if you can ;)"; "I'd love to see organic life". Adventurous, persistent, teasing; ends in a "transformation in a circle of life" | None. `(planned)` |
| Molly the mammal | Small mammal; carries an acorn home, helped by Tachyon along the evolution to humans | ch08 | Speaks in ch08: a greeting when Tachyon meets her and a thank-you at home; warm and short, no science claims. The README has no lines for her | Speaker id `molly`; art is the orb look made into a small mouse-like mammal: a round warm acorn-brown body with two big round ears (pale pink insides), two big eyes, a pale muzzle with a small dark nose and a little smile, and a soft lighter tummy; no teeth or whiskers. The same in the ch08 3D scenes and in the 2D glyph of the platform and string games, where she also holds an acorn. |
| Einstein (Albert) | Scientist who thought the universe stayed the same size and added a push to keep it still; he is said to have called it his biggest blunder, but something like it may be real (dark energy). | ch09 (mentioned in ch11) | No spoken lines; narrated | No cast id yet. `(planned)` |
| Ingrid the Infrared | Announced in the README intro; first appears in chapter 10 (approved by the owner, 2026-12-17) as the redshift companion (infrared light stretched from far away) | ch10 | Speaks in ch10 (approved by the owner, 2026-12-17); sounds warm and a little dry, corrects gently ("Usually.") and likes stretch puns | Cast id `ingrid`; her 3D look is data in `src/three/cast/castLooks.ts`, `ChapterStage` draws every cast member as a `CastOrb` with that look (a procedural look); final AI art is `(planned)` |

## Places and objects

| Name | What it is | Chapters | Notes | Existing art |
|---|---|---|---|---|
| Donum | Planet rich in vegetation, found in a Goldilocks zone; Garry gives his energy to its plants; its star later goes supernova and becomes a black hole | ch06 | Tachyon stays about 3 billion years | None. `(planned)` |
| The wormhole | At the centre where the Big Bang started; leads to another universe; Tera corrects Tachyon that it is not a black hole | ch12 | A love-shape appears over it as the pair disappear | None. `(planned)` |

## Notes

- Legacy art is reference only (see `legacy/BUILDING.md`); do not edit it. Legacy also has `blueBall.xcf` and `redBall.xcf` (generic balls, not cast).
- Faces in the 3D scenes: closed eyes are soft downward curves. There is one mood, `sad` (a small downturned mouth and a slightly lowered lid, never crying), set by a story beat's `art.moods`. Tachyon is sad in the beats `ch01.apart`, `ch02.alone` and `ch12.intro`.
- Harry's bow tie is dark blue `#2B3A67` with a white edge, both in the 3D scenes and in the 2D glyph in the mini-games.
- Voice rule from README: short, warm, joking lines; the narrator explains science in plain words.
- Any new art must have a row in `public/assets/LICENSES.md`.

## Who appears where

| Chapter id | Characters and objects |
|---|---|
| `ch01-she-said-yes` | Tachyon, Girl Tachyon |
| `ch02-lost-and-alone` | Tachyon, Harry, Helen |
| `ch03-birth-of-gamma-ray` | Tachyon, Garry |
| `ch04-escape-into-the-vacuum` | Tachyon, Garry |
| `ch05-goldilocks-zone` | Tachyon, Garry |
| `ch06-circle-of-life` | Tachyon, Garry, Donum |
| `ch07-a-planet-called-earth` | Tachyon |
| `ch08-dinosaurs-to-mammals` | Tachyon, Molly |
| `ch09-smartest-man` | Tachyon, Einstein |
| `ch10-the-runaway-galaxies` | Tachyon, Ingrid the Infrared |
| `ch11-war-within-the-universe` | Tachyon |
| `ch12-you-found-me` | Tachyon, Girl Tachyon (Tera), the wormhole |
