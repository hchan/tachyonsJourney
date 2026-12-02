# Visual QA baselines

`corepack pnpm qa visual` (suite: `tools/qa/suites/visual.ts`) compares still screens against PNGs in
`tests/qa/baselines/<platform>/`. Only `linux/` is committed: fonts and rasterisation differ per OS.

Screens (each reached from a seeded save in localStorage, in this order):

- `title`: the Title screen, no save.
- `story-ch02`: chapter 2, first story beat.
- `minigame-ch06`: chapter 6 timing-ring mini-game at its intro. The orbiting ball moves, so the
  Phaser canvas is masked; the DOM text is compared.
- `attempt-ch06`: the same game after Space is pressed too early, so the attempt panel shows.

The three.js back canvas is always masked, and `prefers-reduced-motion` is emulated.

## Generating baselines (not done yet)

No baseline PNGs are committed yet: the baselines must be rendered on Linux, and the Linux QA runner
was not available when these screens were added. To create them, run on the Linux QA runner:

    corepack pnpm qa visual --update

Review the four PNGs, commit them under `tests/qa/baselines/linux/`, then run `corepack pnpm qa visual`
twice in a row; both runs must pass with fewer than 50 differing pixels per screen. Until the
baselines exist the suite fails on Linux ("no baseline") and skips on other platforms.
