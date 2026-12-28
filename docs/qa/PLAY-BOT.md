# QA play bot

`node tools/qa/run.ts play` (`tools/qa/suites/playthrough.ts`) plays the whole game from Title to the ending through the DOM and CDP, in the suite's own headless Chrome. It needs a `VITE_E2E=1` build, which the runner makes. For the browser safety rules and how keys are sent, see [../TESTING.md](../TESTING.md) and [../PLAYTEST.md](../PLAYTEST.md).

## What the suite checks

- 20 Title enter/exit cycles (`--cycles`) keep exactly one WebGL context and a flat memory baseline.
- `renderer.info.memory` stays steady within each story beat, and Title after the ending matches the first Title reading.
- No page error, `console.error`, HTTP status of 400 or more, or off-origin request.
- No screen is stuck (see the stuck rule below).
- The run reaches the ending within `--max-ms` (20 minutes by default).

## Reading the screen

`__qa.screen()` in `tools/qa/helpers.ts` returns one `kind`: `ending`, `title`, `choice`, `dialog`, `bigbang`, `facts`, `story`, `unknown`, or a mini-game kind starting `mg-`. The five newest games (spin, barcode, fossil, kitchen, redshift) are found by the presence of their `data-*-ui` root, not by visibility, because the stage frame can measure 0x0 at first (T-0760, T-0809).

## The mini-game rule

If there is a Keep going button on screen (a won game waiting for the player), the bot presses it before any other choice. It waits 0.9 s first, so the press is not too early to count.

Otherwise each mini-game is failed on purpose until Skip shows, so nobody has to win. Skip wins if it is offered: the bot checks for it next and clicks it (`Skip`, `Skip this game` or `Skip for now`) the moment it appears, without retrying. Otherwise it presses Try again, Retry or Start again when one is offered, then makes the game's losing move from the table below. If Skip was pressed and the game has not finished 5 s later, that is reported as a bug.

## One row per mini-game screen

These rows apply only while Skip is not offered.

| Screen kind        | What the bot does                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------------- |
| `mg-placeholder`   | Clicks Done or Continue inside `[data-placeholder-minigame]`.                                                   |
| `mg-colourpick`    | Retry if offered, else clicks the first particle button that is not a star (a wrong pick).                      |
| `mg-ratio`         | Retry if offered, else adds three Dark matter and one Dark energy, then clicks Mix it.                          |
| `mg-fusion`        | Retry if offered, else presses `l` then `h` and waits 3.5 s.                                                    |
| `mg-timing`        | Retry if offered (taps do nothing until then), else presses Space.                                              |
| `mg-zone-hold`     | Retry if offered, then holds ArrowLeft for 2.5 s.                                                               |
| `mg-zone-push`     | Retry if offered, then clicks Shoot (a click works whichever element has focus).                                |
| `mg-platformer`    | Retry if offered, then holds ArrowLeft and presses Space for 2.5 s to walk off the ledge.                       |
| `mg-string`        | Retry if offered, then two Space tugs, then holds ArrowDown for 1.2 s.                                          |
| `mg-redshift`      | Retry if offered (looked up unscoped), else clicks Check inside `[data-redshift-ui]` (`redshiftClick`, T-0861). |
| `mg-force`         | Skip if offered (in the panel), else Try again (unscoped), else the push button `forceAnswerButton` reads from the question (any if not). |
| `mg-spin`          | No bot: Try again if shown (unscoped), else the first enabled button in `[data-spin-ui]` (`fallbackClick`).     |
| `mg-barcode`       | No bot: as spin, with `[data-barcode-ui]`.                                                                      |
| `mg-fossil`        | No bot: as spin, with `[data-fossil-ui]`.                                                                       |
| `mg-kitchen`       | No bot: as spin, with `[data-kitchen-ui]`.                                                                      |
| `mg-dodge` / other | No bot: presses Try again if offered, else waits 1 s until Skip appears.                                        |

The attempt panel (Try again, Skip for now) is mounted beside the game root, not inside it, so a retry is always looked up unscoped.

## The stuck rule

A screen is stuck when its kind, line, chapter and step have not changed for 120 s (`stuckMs`). The suite takes a `stuck-<chapter>-<kind>` screenshot, reports a bug and stops the run.

## Opening card screenshot

On the first `dialog` screen of each chapter, before clicking Continue, the suite takes one `<chapter>-opening-card` screenshot (`openingCardShot` in `playthrough.ts` decides once per chapter) and reports a bug if `.chapter-opening__quote` is missing. Before the shot it waits until `.chapter-opening` has computed opacity 1 (the card fades in over 600 ms), for at most `OPENING_FADE_WAIT_MS` (1500 ms), so the picture is not faint.

## Tests

`tools/qa/suites/playthrough.test.ts` and `tools/qa/helpers.test.ts` cover the fallback click, the redshift click, the Keep going choice and the classifier. The ch01 "stuck" in the spin game on an earlier remote run was the play bot's, not the probe's; T-0760 and T-0809 fixed it. A remote re-run of `qa play --remote` after those fixes has not been confirmed.
