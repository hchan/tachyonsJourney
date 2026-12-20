# Asset licences

One row per file under `public/assets/` (paths relative to this folder). `src/game/licenses.test.ts` fails on any file without a row and lists every UNKNOWN row. Verdicts come from `docs/ASSET-LICENSES.md` (updated 2026-12-20). The owner-made files are `owner-made` (shippable until replaced by new art); the Tangerine fonts and their licence text are `cleared`. No UNKNOWN, blocked or unconfirmed row may ship in a public build.

Status: `unknown`, `owner-made-unconfirmed` (presumed owner's own work, not confirmed in writing), `owner-made` (owner states own work, in writing), `cleared` (licence proven). Source for the images and fonts: copied from `legacy/android/assets/`.

| File | Source | Author | Licence | Status |
|---|---|---|---|---|
| `img/spritemap/tachyonWatching.png` | legacy/android/assets/img/spritemap; made from gimp/sprites/tachyonWatching.xcf | owner | owner states own work, made in a simple paint program, 2026-12-01; to be replaced by new art | owner-made |
| `img/spritemap/tachyonScreaming.png` | legacy/android/assets/img/spritemap; made from gimp/sprites/tachyonScreaming.xcf | owner | owner states own work, made in a simple paint program, 2026-12-01; to be replaced by new art | owner-made |
| `img/redBall.png` | legacy/android/assets/img; made from gimp/redBall.xcf | owner | owner states own work, made in a simple paint program, 2026-12-01; to be replaced by new art | owner-made |
| `img/blueBall.png` | legacy/android/assets/img; made from gimp/blueBall.xcf | owner | owner states own work, made in a simple paint program, 2026-12-01; to be replaced by new art | owner-made |
| `fonts/Tangerine_Regular.ttf` | legacy/android/assets/fonts; name table "Copyright (c) 2010 by Toshi Omagari"; upstream Google Fonts release (google/fonts repository on GitHub, folder ofl/tangerine; METADATA.pb: license OFL, repository googlefonts/TangerineFont); checked 2026-12-20; upstream release, file differs (SHA-256 differs from upstream Tangerine-Regular.ttf; same name, version 1.3, copyright and trademark strings) | Toshi Omagari | OFL-1.1, text in `fonts/OFL-Tangerine.txt` (copied from upstream 2026-12-20) | cleared |
| `fonts/Tangerine_Bold.ttf` | legacy/android/assets/fonts; name table "Copyright (c) 2010 by Toshi Omagari"; upstream Google Fonts release (google/fonts repository on GitHub, folder ofl/tangerine; METADATA.pb: license OFL, repository googlefonts/TangerineFont); checked 2026-12-20; upstream release, file differs (SHA-256 differs from upstream Tangerine-Bold.ttf; same name, version 1.3, copyright and trademark strings) | Toshi Omagari | OFL-1.1, text in `fonts/OFL-Tangerine.txt` (copied from upstream 2026-12-20) | cleared |
| `fonts/OFL-Tangerine.txt` | OFL.txt from the google/fonts repository on GitHub, folder ofl/tangerine, fetched 2026-12-20 | Toshi Omagari (copyright holder named in the text) | OFL-1.1 | cleared |
