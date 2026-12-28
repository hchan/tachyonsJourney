# Asset licence inventory

Scope: every asset under `legacy/android/assets/` and `legacy/gimp/`. Source: file metadata read from the repo on 2026-11-30 (`file`, `strings`, `.fnt` headers); no font file or font licence text ships under `public/assets/` (T-2065). Status: draft; the owner-made files are `owner-made` (2026-12-20, T-0095); the other rows stay as listed.

Update 2026-12-01: T-0092 (merge 869da1f) removed the music track, the Stoney Billy font files, the three sound effects and `particle.png` from `public/assets/`. They are no longer shipped; the files remain in `legacy/` and git history (see D7 in [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md)). The particle is drawn at runtime (`src/game/ui/particleTexture.ts`). Their rows below stay as audit facts.

Update 2026-12-28: T-2065 removed the two Tangerine font files and `OFL-Tangerine.txt` from `public/assets/`. The game downloaded the fonts but never showed them; titles use a system serif. The font files remain in `legacy/` and git history, the OFL text in git history. Restoring a font means restoring its OFL text and its rows in `public/assets/LICENSES.md` too.

Status values: `cleared` (licence proven and shippable), `unknown` (no provenance or licence), `blocked` (must not ship), `owner-made-unconfirmed` (presumed owner's own work, nothing in the repo says so), `owner-made` (owner states own work, in writing; shippable only until replaced).

## Inventory

| File or group | Kind | Origin as far as the repo shows | Author | Licence | Status | Notes |
|---|---|---|---|---|---|---|
| `music/Loving Everything I Find.mp3` | music | ID3 tags: title "Loving Everything I Find", artist "Adam Michaels", album "2Simple", year 2012, publisher "Freeplaymusic" (BMI/ASCAP). Composers tagged: Adam M. Greenberg, Edgar Jaude, Katrina Russ | Adam Michaels (per tag) | none recorded | unknown | NOT SHIPPED (dropped by T-0092). Tags show a third-party library track, not a licence. Freeplaymusic terms were not checked and may not allow a game or web release. Blocks a public release |
| `fonts/STONB___.TTF` | font | Embedded name "Stoney Billy", dated 2001-09-12, made with Fontographer; the copyright string is truncated in the file (reads "2001, Font...licious Fonts") | unverified (tag points at a font foundry) | none embedded | unknown (UNVERIFIED) | NOT SHIPPED (dropped by T-0092). Fonts from this kind of source are often free for personal use only. Commercial use and web embedding (`@font-face`) need checking against the source licence before any use |
| `fonts/StoneyBilly.fnt`, `fonts/StoneyBilly.png` | bitmap font | Rendered from the Stoney Billy TTF (72 px, 80 glyphs) | derived from Stoney Billy | same as the TTF | unknown | NOT SHIPPED (dropped by T-0092). Derivative of the row above; cleared only if that is |
| `fonts/Tangerine_Regular.ttf`, `fonts/Tangerine_Bold.ttf` | font | Name tables: "Tangerine", "Copyright (c) 2010 by Toshi Omagari", version 1.3. Upstream Google Fonts release: https://github.com/google/fonts/tree/main/ofl/tangerine (METADATA.pb: license OFL, designer Toshi Omagari), checked 2026-12-20 | Toshi Omagari | OFL-1.1; full text was shipped as `fonts/OFL-Tangerine.txt` (copied from upstream OFL.txt, 2026-12-20) | cleared | NOT SHIPPED (removed by T-2065). Upstream release, file differs: our two TTFs have a different SHA-256 from the upstream ones (and a different size), but name, version 1.3, copyright and trademark strings match. Owner decision D5 (2026-12-01): check the upstream release. Keep the copyright notice and the OFL text with the fonts. OFL forbids selling the font alone and reusing the reserved name for modified versions |
| `fonts/arial-15.fnt`, `fonts/arial-15_00.png` | bitmap font | Header: face "Arial", size 15, generated bitmap | Monotype (Arial) | proprietary | blocked | Arial-derived. Do not ship; use the Stoney Billy or Tangerine path instead once cleared (both dropped since: T-0092, T-2065) |
| `sound/explosion.mp3` | sound effect | MP3, 128 kbps, ID3 v2.3 header with no useful tags | unknown | none recorded | unknown | NOT SHIPPED (dropped by T-0092). No provenance |
| `sound/mediumExplosion.ogg` | sound effect | Ogg Vorbis (libVorbis 1.2.0), no tags | unknown | none recorded | unknown | NOT SHIPPED (dropped by T-0092). No provenance |
| `sound/tachyonScreaming.ogg` | sound effect | Ogg Vorbis mono (libVorbis 1.2.0), no tags | unknown | none recorded | unknown | NOT SHIPPED (dropped by T-0092). No provenance. Name suggests a character voice; may be a recording of the owner |
| `badlogic.jpg` | image | libGDX project template placeholder (256x256) | libGDX project | n/a (template) | blocked | Drop; do not ship. Not used by the game |
| `img/icon.png` | image | 1024x1024 app icon | owner | owner states own work, made in a simple paint program, 2026-12-01; to be replaced by new art | owner-made | |
| `img/redBall.png`, `img/blueBall.png` | image | 100x100 sprites; sources `gimp/redBall.xcf`, `gimp/blueBall.xcf` | owner | owner states own work, made in a simple paint program, 2026-12-01; to be replaced by new art | owner-made | |
| `img/spritemap/tachyonScreaming.png`, `tachyonWatching.png` | spritesheet | Sources `gimp/sprites/tachyon*.xcf` (also Smiling, ScreamingSingle) | owner | owner states own work, made in a simple paint program, 2026-12-01; to be replaced by new art | owner-made | The Tachyon character art |
| `gimp/*.xcf`, `gimp/sprites/*.xcf` | GIMP sources | `tachyonsJourney`, `blueBall`, `redBall`, four `tachyon*` sprites | owner | owner states own work, made in a simple paint program, 2026-12-01; to be replaced by new art | owner-made | Check layers for pasted third-party images |
| `gimp/gimpTips.txt` | notes | Plain text editing tips | presumed owner | none | owner-made-unconfirmed | Not shipped |
| `effects/explosion.p`, `stars.p`, `hydrogenCollision.p` | particle configs | libGDX ParticleEditor output | presumed owner | none recorded | owner-made-unconfirmed | Config data only; the Phaser port will not reuse the format |
| `effects/particle.png` | image | 32x32 particle texture | unknown (may be a libGDX sample) | none recorded | unknown | NOT SHIPPED (dropped by T-0092). Check whether it came from the libGDX ParticleEditor defaults |
| `blender/*.blend`, `*.blend1`, `*.fbx`, `*.g3dj` (sphere, terry, blackHole) | 3D models | Blender sources and exports | presumed owner | none recorded | owner-made-unconfirmed | `.blend1` are Blender backups; do not ship |
| `blender/*.png` (sphere, terry, blackHole) | textures | 32x32 model textures | presumed owner | none recorded | owner-made-unconfirmed | |
| `blender/convert2G3DJ.pl`, `convert2G3DJ.sh` | scripts | FBX to G3DJ conversion helpers | presumed owner | none recorded | owner-made-unconfirmed | Tooling, not shipped |

## How to fill a row

Replace the origin, author and licence cells with facts, then change the status. Record in the notes cell:

1. Source: where the file was obtained (page or purchase record).
2. Author: person or company, as the source names them.
3. Licence id: SPDX id (for example `OFL-1.1`, `CC-BY-4.0`, `CC0-1.0`) or the exact name of a custom licence.
4. URL: the page that states the licence, plus a saved copy of the text if it may change.
5. Date: when the licence was checked.
6. Who confirmed: for owner-made files, the owner's written confirmation (a sentence in the row or in the ticket).

Mark `cleared` only when all six are present and the licence allows commercial web distribution by a children's product with attribution handled.

## Release rule

No row may be `unknown`, `blocked` or `owner-made-unconfirmed` in a public build. Blocked files are removed from the shipped asset set, not merely hidden. `tools/ci/release-assets.ts` (T-0091) fails the `pages.yml` deploy if a file shipped in `dist/assets` has no row or a row that is not `cleared` or `owner-made`; it is not part of `gate`. The credits screen that lists authors and licences exists (`src/game/ui/CreditsPanel.ts`, opened from the title screen; T-0059).

## Questions for the owner

1. Where did the music "Loving Everything I Find" come from (Freeplaymusic download, which account or licence terms), and may it be used in a public web game?
2. Where did the Stoney Billy font come from, and does its licence allow commercial use and web embedding?
3. Where did the three sound effects (explosion, medium explosion, tachyon screaming) come from, and who recorded or made them?

Answered 2026-12-01 (D4, D5): the sprites, balls and icon are the owner's own work (rows `owner-made`); Tangerine was checked against the upstream Google Fonts release (T-0095) and later removed as unused (T-2065). Still unconfirmed in writing: the Blender models, the particle configs and the notes file (not shipped).
