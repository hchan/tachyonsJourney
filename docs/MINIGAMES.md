# Mini-games

Scope: the shared `MiniGameScene` contract and each mini-game as built in `src/game/minigames/`. Source of truth: `src/game/minigames`, `src/game/scenes/minigameMap.ts`; status: current. Which ticket built which game is in [story/MINIGAME-PLAN.md](story/MINIGAME-PLAN.md). Anything marked `(planned)` does not exist yet.

## The contract

- Every game extends `MiniGameScene` (`src/game/minigames/MiniGameScene.ts`). It receives `MiniGameSceneData` (`init`: a `MiniGameInit` with chapter id, spec, difficulty, reduced motion, seed; optional `onFinish`).
- A spec may carry an optional `intro`. Every game in `MINIGAME_SCENES` shows it above `howToPlay` through `introLine()` (`src/game/minigames/introLine.ts`), which adds nothing when the intro is missing or blank.
- A game calls `win()` on success and `missed()` on a miss. It never calls the Director and never writes saves.
- The result is one `MiniGameResult` (`outcome` is `won` or `skipped`, plus `failedAttempts`). It goes to `onFinish` and to the scene event `minigame-finish` (`MINIGAME_FINISH_EVENT`). `MiniGameFlow` reports exactly once; later calls are ignored.
- A win is held until the player presses "Keep going". `win()` marks the game finished and plays the success cue at once, but reports nothing: the scene stays up, so the win line, the sparkle and any fact can be read. The button (`[data-keep-going]`, at least `HIT_CSS` tall, in the Hint button's place) reports the result once, as does the public method `keepGoing()`, which does nothing when no win is held. No timer moves on. Only a press that starts at least 800 ms after the win counts, so a key held or mashed from play does nothing (its auto-repeat too, and a Space keyup whose keydown was earlier or on another element); a click with no press event (assistive technology) counts after the same wait. Focus moves to the button. If a dialog is open at the win, focus moves there once the last dialog closes and the 800 ms wait starts again then; a press is ignored while a dialog is open. Its `aria-describedby` points at the game's live line, and at the game's win detail where it has one (`winDetailId()`, the science fact in the fossil game); it is not a live region. `skip()` and `unavailable()` report at once. Leaving or restarting the scene before the press drops the held result, so nothing is saved.
- There is no losing outcome. `missed()` counts the miss and shows the shared attempt panel (`attemptPanel.ts`): a kind line, the chapter's `hint` (and `tip`, if any) and "Try again" from the first miss, and "Skip for now" from the second (`skipOffered`). Every game also has a "Hint" button (`[data-hint-button]`, `HIT_CSS` size, `z-index:20` so it sits above game DOM and the panel) from the start. In larger windows it is at the top right of the stage, just under the Menu button (right inset 0.5rem with the safe area); in windows up to 1023px wide or up to 575px tall it is in the top-left corner, level with Menu ([UI-SCALE.md](UI-SCALE.md#mini-game-buttons-in-small-windows)). Pressing it shows the panel with only the hint and tip and a "Close" button, no Retry or Skip, and it is not a miss (`failedAttempts` stays 0). Pressing Hint again, Close or Escape hides it; `aria-expanded` follows. Close, and Escape from inside the panel, focus the element the game's `playFocus()` returns (the Hint button when it is null); Escape with focus elsewhere leaves it there. The button hides after a miss (the miss panel already has the hint), returns on Retry, and hides once the game is won or skipped (a hint panel open at that moment closes too). It has no hotkey, so it cannot clash with game keys. See [NO-GAME-OVER.md](NO-GAME-OVER.md).
- The attempt panel sits at the bottom of the stage, across its full width, and stops below the sound caption. The words (kind line, hint, tip and the "Try it easier" nudge) are in a block above a row of buttons ("Try again", "Try it easier", "Skip for now", "Close"; only those that apply show). Words that do not fit scroll in their own block; the whole panel scrolls only if there is no room even for the buttons. While words are out of view, the block is a keyboard stop (see [KEYBOARD.md](KEYBOARD.md#after-a-miss)). The row moves up when it would sit under the Privacy link, and the block of words narrows when it would reach under Hint, Keep going or Menu (`attemptPanel.ts`, T-1834).
- `PlaceholderMiniGame` is the fallback for any chapter id not in `MINIGAME_SCENES`; it reports `skipped` through `unavailable()` with 0 failed attempts when the player continues. No current chapter uses it.
- Reduced motion: `init()` takes the saved setting or the shell's registry value `reducedMotion` (`REGISTRY_REDUCED_MOTION_KEY`) and puts the result in `miniInit.reducedMotion`.
- Teardown: `mountOverlay()` puts DOM inside `#stage-frame`, `trackDom()` removes nodes, `onTeardown()` runs cleanups; the base also clears timers and tweens on shutdown.
- Text size: DOM text uses `uiFont(...)` from `src/core/uiScale.ts`, never a fixed `px` size. `textScale.test.ts` reads each game's source and fails on `font: Npx`.

## Which scene plays which chapter

`MINIGAME_SCENES` in `src/game/scenes/minigameMap.ts` maps ids to scene keys; `src/game/scenes/lazyScenes.ts` loads each class on first use. Both ch10 ids (`ch10.game`, `ch10.redshift`) map to the Redshift scene; ids that are not mapped fall back to the placeholder.

| Scene       | File                                              | Chapters                            |
| ----------- | ------------------------------------------------- | ----------------------------------- |
| Fusion      | `src/game/minigames/fusion/FusionGame.ts`         | ch02                                |
| Dodge       | `src/game/minigames/dodge/DodgeGame.ts`           | ch01, ch11                          |
| Platformer  | `src/game/minigames/platformer/PlatformerGame.ts` | ch03, ch08                          |
| ColourPick  | `src/game/minigames/colourpick/ColourPickGame.ts` | ch04                                |
| Zone        | `src/game/minigames/zone/ZoneBandGame.ts`         | ch05, ch07                          |
| Timing      | `src/game/minigames/timing/TimingRingGame.ts`     | ch06                                |
| Ratio       | `src/game/minigames/ratio/RatioMixerGame.ts`      | ch09                                |
| String      | `src/game/minigames/string/StringGame.ts`         | ch12                                |
| SpinPair    | `src/game/minigames/spinpair/SpinPairGame.ts`     | ch01 (`ch01.spin`)                  |
| Kitchen     | `src/game/minigames/kitchen/StarKitchenGame.ts`   | ch02 (`ch02.kitchen`)               |
| Barcode     | `src/game/minigames/barcode/StarBarcodeGame.ts`   | ch04 (`ch04.barcode`)               |
| Force       | `src/game/minigames/force/ForceGame.ts`           | ch09 (`ch09.force`)                 |
| Fossils     | `src/game/minigames/fossils/FossilLayersGame.ts`  | ch08 (`ch08.fossils`)               |
| Redshift    | `src/game/minigames/redshift/RedshiftGame.ts`     | ch10, ch10 (`ch10.redshift`, bonus) |
| Placeholder | `src/game/minigames/PlaceholderMiniGame.ts`       | fallback, no chapter                |

Each folder has a `*.test.ts` beside its scene. Pure rules live in `src/core`. Mission and how-to-play text come from the chapter data (`miniGame` in `src/story/chapters/`), not from the scene.

## Fusion (ch02)

Launch Harry and Helen, two hydrogen atoms, so they meet. Pointer: click or tap each atom (the on-screen DOM controls). Keyboard: `H` launches Harry, `L` launches Helen. When both are launched the outcome is revealed after the slower one lands: a match is a join; the first miss in an attempt only shows a hint, and the next calls `missed()`. It takes two joins (`JOINS_NEEDED`): the first starts a round with a narrower window, and the second calls `win()`. Reduced motion: the win burst is one soft fade with no travel, and the atoms are created with the reduced flag. Retry resets the aim.

Pure rules: `src/core/fusion.ts`. `newFusion(difficulty)` starts an attempt, `launch(state, id, nowMs)` records a launch and judges the arrival gap once both are launched, `fuses(gapMs, windowMs)` is true when the gap is inside the window, `windowMs(state)` gives the window (400 ms gentle, 250 ms normal, 25% narrower after a join, never below 150 ms), `arrivalTime(id, launchMs)` adds each atom's travel time (`TRAVEL_MS`; Harry is slower), `retry(state)` starts again after a miss and `hintFor(state)` says who was late.

## Dodge (ch01, ch11)

ch01: keep close to the leader while dodging. ch11 (`star` variant, chosen by `variantFor(spec.id)`): dodge the receding star's pull. Pointer or touch: drag to steer. Keyboard: arrow keys. Hits only slow progress; when the player gets tired (state `tired`) it calls `missed()`, reaching the end calls `win()`. Reduced motion: a quarter of the stars, slower motion and drift.

## Platformer (ch03, ch08)

Run and jump along ledges. Keyboard: `Left`/`A`, `Right`/`D`, jump with `Space`, `Up` or `W`. Touch: on-screen DOM buttons (at least 44 px) in the stage frame. Every second fall calls `missed()`; the first fall says "Oops! Back to the last ledge." and puts the player back. Reaching the end calls `win()`. `reducedMotion` is passed to the platformer config.

Pure level data: `src/core/platformerLevels.ts`. `levelFor(miniGameId, options)` returns the `Level` for `ch03.game` or `ch08.game` (`gentle` eases gaps, `reducedMotion` freezes platforms). `jumpReach(rise)` is the longest crossable gap for a given rise, `isLeapReachable(from, to)` checks a leap against it with `REACH_MARGIN` slack, and `stageIndexAt(level, ledge)` picks the ch03 energy-story stage for the best ledge reached.

## ColourPick (ch04)

Pick Garry, the green-light particle, from near wavelengths. Garry is also the only star-shaped particle, so colour is not the only cue. Pointer, touch and keyboard: the particles are DOM buttons in a labelled group ("Particle N, shape"); the first is focused. There are three rounds (`ROUND_COUNT`): a right pick moves to the next, and the third calls `win()`. The first two wrong picks in a round show a hint; the third calls `missed()`. Retry deals the current round again with a new seed. No motion, so reduced motion changes nothing.

## Zone (ch05 hold, ch07 push)

`zoneModeFor(spec.id)` picks the mode: ch07 pushes, everything else holds.

- Hold (ch05): keep a planet in the liquid-water band. Pointer: hold the "Toward star" or "Away from star" buttons. Keyboard (T-0399): `ArrowLeft` steers toward the star, `ArrowRight` away; a focused button also steers while `Enter` or `Space` is held.
- Push (ch07): slingshot the planet into the band. Pointer: drag back and release, or the Weaker, Stronger and Shoot buttons. Keyboard (T-0399): `ArrowLeft`/`ArrowDown` weaker, `ArrowRight`/`ArrowUp` stronger (strength 1 to 15), `Enter` or `Space` shoots. A focused button keeps its own `Enter` and `Space`.

Reaching the band calls `win()`; a failed attempt calls `missed()` once. Reduced motion: `ZoneBandGame` reacts live through `onReducedMotionChange`.

## Timing (ch06)

Tap when the ring lines up. Pointer: tap the zone. Keyboard: `Space`. Each on-time tap shrinks the ring; enough on-time taps (`TAPS_TO_ESCAPE`) call `win()`, and a mistimed tap calls `missed()`. Reduced motion: the ring fade is set at once instead of tweened.

## Ratio (ch09)

Mix dark matter and dark energy at 2 : 5, then press "Mix it". Pointer or touch: DOM buttons (at least 44 px). Keyboard: `M` and `N` add and remove dark matter, `E` and `R` add and remove dark energy, `Enter` mixes. A correct mix calls `win()`, otherwise `missed()`. Reduced motion: the mini-universe lean is drawn at once instead of tweened.

## Force (ch09, `ch09.force`)

The second ch09 game, played after the ratio mixer. Each question shows a wire with a current and a magnetic field; the player picks the push direction from six DOM buttons (Up, Down, Left, Right, Into the screen, Out of the screen) or keys 1 to 6. Pure rules are in `src/core/force.ts` (`forceOn`, `makeRound`). The first wrong push in an attempt only shows the hint; the next opens the miss panel through `missed()`. Try again keeps the question the player was on ("No problem, try this one again."), and "Try it easier" shortens the round from five questions to three. Five right answers (three when gentle) call `win()`. The QA bot reads the question text and clicks the right button (`forceAnswerButton`, `tools/qa/helpers.ts`).

## SpinPair (ch01, `ch01.spin`)

Watch her spin, then give the linked spin. Playback uses `time.delayedCall` (no per-frame counting); each move shows an arrow glyph, a position on the ring and a DOM line such as "Move 3 of 7: UP". Answer with the arrow keys or four DOM buttons (`aria-label` "Spin up" and so on, at least 44 px). Round 1 is a copy, rounds 2 and 3 are mirrored ("yours is found down when hers is up"). After round 1 the chapter's `spec.tip` shows as DOM text with its tag and a "Got it" button, once. One wrong move gives a free replay; a second miss calls `missed()`. "Try it easier" (`resetAttempt()` reads `difficulty`) uses the gentle round lengths and slower playback. Reduced motion: no pulse tween, only the highlight; it also reacts live through `onReducedMotionChange`. At most 1.43 highlights per second. Three rounds call `win()`.

Pure rules: `src/core/spinPair.ts`. `createSpinPair(seed, difficulty)` starts round 1, `beginInput` opens the answer phase, `expectedAnswer` gives the next spin wanted, `answerSpin(state, dir)` returns `{ state, result }` (`ok`, `replay`, `missed`, `roundWon` or `won`), and `advanceRound` and `retryRound` move on or repeat. `linkedSpin(dir, rule)` is the partner spin (copy or mirror), `roundRule(round)` picks the rule, and `playbackTiming` and `highlightsPerSecond` give the playback pace.

## String (ch12)

Opening: the player tugs the string twice (`Space` or `Enter`, or a tap); each tug plays a string-note cue and posts one live line (draft for owner, `TUG_LINES`). The glide starts 5 seconds (game time, `TUG_READ_MS`) after the second tug, so its line can be read. Steering works meanwhile. The first bead, at the start of the string, lights and sounds at once, and its line waits too. The wait pauses while the hint is open. `S` or the "Skip the tugs" button skips the opening with no cues and no wait; retry starts it again. Under reduced motion the string does not shake, it only gets a static highlight. Then follow the string with the tachyon. Pointer: drag. Keyboard: `Up` and `Down`. Drifting off only slows progress, so this game never calls `missed()` and always ends in `win()`; skip is never needed. Reduced motion: the string is flat (`stringY` returns the middle line). Behind it, `mountStringStage` (`src/game/minigames/string/stringStage.ts`) shows `StringStage` (`src/three/stages/StringStage.ts`) on the back canvas: the `wormhole` backdrop and, high up and far back, a glowing 3D string between the Tachyon and Tera orbs with a bead that rides to the glide's `progress`. A tug or a reached bead sets the 3D string shaking, reached beads add harmonics, and it glows brighter as the glide goes on. It is scenery only: the 2D string is still the one the player steers. Under reduced motion the 3D string is straight and the backdrop comes to rest. The stage loads lazily; without WebGL2, or if loading fails, the game is the 2D one alone.

Pure glide: `src/core/stringPath.ts`. `stepString(state, steer, dtMs, difficulty)` advances progress and offset from elapsed milliseconds, `speedFraction(offset, difficulty)` is the speed as a fraction of base (never below `MIN_SPEED_FRACTION`), `maxDurationMs(difficulty)` bounds the whole glide, `isStringEnd(state)` tests for the end, and `beadPositions(count)` spaces the beads from 0 to 1.

## Redshift Ruler (ch10, `ch10.game`; bonus `ch10.redshift`)

Sort galaxy cards from nearest to furthest, then press Check. Further galaxies are shifted more towards red (Hubble-Lemaître law, established), so each card shows a hydrogen line in nanometres, a position strip and a shape glyph, so colour is never the only cue. Pure rules are in `src/core/redshift.ts` (`makeRound`, `judgeOrder`, `hintFor`). Pointer: drag a card. Keyboard: pick a card, then Left or Right moves it; Enter checks. A wrong order gives a kind hint through `missed()`; the right order calls `win()` with a line tagged established. The round has 3 cards when gentle and 4 otherwise ("Try it easier" rebuilds it). Chapter 10 is approved by the owner (2026-12-17).

## Placeholder (fallback)

`PlaceholderMiniGame` shows the mission, "This game is coming soon." and a Continue button that reports `skipped`. It stands in for a mini-game id with no entry in `MINIGAME_SCENES`; no chapter needs it now.

## Bonus games

A bonus game is an extra game listed in its chapter's `extraMiniGames` that no step of that chapter plays. Only `ch10.redshift` is one today. The other listed extras (`ch01.spin`, `ch02.kitchen`, `ch04.barcode`, `ch08.fossils` and `ch09.force`) are chapter steps. Bonus games live in the Explore menu, each unlocked once its chapter is finished. `bonusGames()` in `src/core/bonusGames.ts` lists them in registry order with an `unlocked` flag (true once the chapter is completed); it skips placeholder chapters and any extra a chapter step already plays. `ch10.redshift` is mapped in `MINIGAME_SCENES` and covered by the contract tests. The flow: Title -> Explore -> `BonusGamesPanel` (`openBonusGamesPanel` in `src/game/ui/BonusGamesPanel.ts`, opened from `ExplorePanel`) -> `Director.playBonus(miniGameId)` -> back to the Title with the Explore panel reopened (`{ reopen: 'explore' }`).

`playBonus` returns false for an unknown id, a placeholder or unfinished chapter, or a game a chapter step already plays, and never touches the save.

To preview a single game in a dev build (`corepack pnpm dev`), open the page with `?minigame=ch10.redshift` (or another full id, such as `ch02.kitchen`). A full id jumps straight to that game; `?minigame=chNN` opens the chapter's first mini-game step (`?minigame=ch02` opens `ch02.game`, `?minigame=ch04` opens `ch04.barcode`). The jump is dev only (`devJump.ts`, under `import.meta.env.DEV`).

## StarKitchen (ch02, `ch02.kitchen`)

Cook heavier atoms: a 5x5 grid of DOM tiles, each with a letter and a shape so colour is never the only cue. Pick a tile, then a tile beside it, to fuse them. Pointer or touch: click or tap. Keyboard: arrow keys move the focus, `Enter` picks, `Escape` puts a tile back. A pair that does not fit gives a kind hint through `missed()`; enough helium-4 calls `win()`. Reduced motion: the soft fade on merged tiles is skipped (read each time).

Pure rules: `src/core/fusionChain.ts`. `newBoard(seed, difficulty)` builds the 5x5 board (`GRID`), `fuse(state, a, b)` tries one fusion (H + H = D, D + H = helium-3, two helium-3 = helium-4) and returns `{ ok, state, message }`, `areNeighbours(a, b)` checks that two tiles touch, `hasMove(tiles)` says whether any pair can merge, and `goalFor(difficulty)` gives the helium-4 target (1 gentle, 2 normal).

## StarBarcode (ch04, `ch04.barcode`)

Read the starlight barcode. Phaser draws the star as a soft rainbow strip over the 380 to 700 nm scale, with rounded corners and dark lines, in a dark rounded frame. Each element has its own row with its name and key, so position and a label tell elements apart: an empty framed bar until it is picked, then the rainbow with that element's dark lines, inside a bright rim. Lines under 1.5 nm apart (sodium's doublet) are drawn as a pair with a gap. In high contrast the star and a picked row are plain white bands with black lines, and unpicked rows are dark grey with a white outline. Ruler numbers, row labels and buttons are DOM text. Pick the elements that make the lines with a click, a tap or keys `1` to `4`; `Enter` or the Check button checks. A wrong answer says where the unexplained lines sit and calls `missed()`; the right set calls `win()` on the last round, and an earlier round moves on to a busier star. Reduced motion: the line fade is drawn at once, and it reacts live.

## FossilLayers (ch08, `ch08.fossils`)

Put the fossils in the right rock layers, oldest at the bottom. Fossil cards and layer buttons are DOM (`aria-label` "Fossil: name" and "Layer N of M"); each card shows its name, so the picture is a bonus. Pick a card, then its layer. Pointer or touch: click or tap. Keyboard: arrow keys move the focus, `Enter` chooses. Filling every layer judges the stack: a wrong stack gives a kind hint through `missed()`; a right one digs the layers open one by one, shows each age, then calls `win()`. Reduced motion: the dig is shown at once.

## Free first miss

In a game with a free first miss, the first miss in an attempt only shows a hint: it does not call `missed()` (no fail cue, no panel, nothing reported). The second miss does. The free miss is back after Try again and after a shutdown-then-create restart. `freeFirstMiss.contract.test.ts` enforces it; every scene class in `MINIGAME_SCENES` is listed there as free (driven by a test) or exempt (with a reason). One line per scene key:

- `minigame-fusion` (Fusion): free. A launch that does not fuse is hint only.
- `minigame-platformer` (Platformer): free. The first fall of each pair is free; every second fall calls `missed()`.
- `minigame-timing` (Timing): free. A first mistimed tap is hint only.
- `minigame-kitchen` (StarKitchen): free. A first pair that does not fit is hint only.
- `minigame-ratio` (Ratio): free. A first wrong mix is hint only; the mix stays.
- `minigame-redshift` (Redshift Ruler): free. A first wrong order is hint only; the order stays.
- `minigame-fossils` (FossilLayers): free. A first wrong stack is hint only; the stack stays.
- `minigame-force` (Force): free. A first wrong push is hint only; the question stays. Try again keeps the question, and Try it easier cuts the round from 5 to 3.
- `minigame-dodge` (Dodge): none. `missed()` fires when the status turns tired.
- `minigame-string` (String): none. It never calls `missed()`.
- `minigame-zone` (Zone): none. A failed status goes straight to `missed()`.
- `minigame-barcode` (StarBarcode): none. A wrong barcode goes straight to `missed()`.
- `minigame-colourpick` (ColourPick): none by this rule. It gives two free wrong picks per round (a counter, not a flag); the third opens the panel.
- `minigame-spin` (SpinPair): none by this rule. Its free replay is a core-state result (`answerSpin` "replay"), not a scene flag.

## Fact-card word highlights

`termSpans(text, terms)` in `src/core/termSpans.ts` finds Word book terms in a line of text for the fact cards (`FactCardView` uses it). It matches whole words, ignores case, links a simple plural (s, es) to the singular, lets the longest match win, marks each term once, and returns non-overlapping `{ start, end, term }` spans sorted by start.

## Tests

- `gentleMode.contract.test.ts` reads each mapped scene's source and requires it to read `init.difficulty`, so "Try it easier" really changes the game (an exemption list, empty today, takes a reason per scene).
- `allGames.contract.test.ts` runs every mapped scene, with and without reduced motion, through the contract: two misses show Skip, Skip reports `skipped` with `failedAttempts` 2, and shutdown leaves no key, pointer, window, scene-event or DOM leftovers. It also checks that the checker itself catches a deliberately broken scene.
- `frameMotion.contract.test.ts` checks per-frame motion under reduced motion (the tween contract is `reducedMotion.contract.test.ts`). Each scene has one row: a probe of one decorative value (Dodge star drift, Fusion electron orbit, Platformer moving windows, String sway, Zone steam lift) that must not move with reduced motion on, nor after a live `changedata-reducedMotion` flip, while it must move with motion on. Dodge is the one `calmer` row: its documented design is slower drift, so the reduced drift only has to be smaller. Games with no per-frame value, and Timing (its orbit is the game itself), are exempt with a reason in the table. A stub whose wobble ignores reduced motion must fail. `contractIds.test.ts` checks every scene has a row.
- `heldKey.contract.test.ts` enforces the held-key rule: confirm, fire and answer keys act once per press (a repeat from a held key is ignored); movement keys, including the platformer jump, may be held. Each allowed held key is listed per game in `ALLOWED_HELD` with a reason. `KNOWN_GAPS` lists any open held-key bug; it is empty today.
- `keepGoing.contract.test.ts` runs every mapped scene through the held win: nothing is reported until a proper press on "Keep going", which reports once; held and mashed keys and long waits report nothing; quit and restart drop the win; Skip still reports at once. The scene harness presses Keep going for other tests whenever they read the results, unless they pass `holdWin: true`.
- `MiniGameScene.test.ts`, `attemptPanel.test.ts` and `PlaceholderMiniGame.test.ts` cover the base, the panel and the placeholder.
- `textScale.test.ts` guards fixed font sizes (above).
- `testing/sceneHarness.ts` is the fake Phaser scene harness these tests use.
- Run one file with `corepack pnpm exec vitest run src/game/minigames/allGames.contract.test.ts`.

## Adding a mini-game

1. Add a folder and a class extending `MiniGameScene`. Implement `build()` and `resetAttempt()`. Call `win()` and `missed()`; never the Director.
2. Put the mission, `howToPlay` and `hint` in the chapter's `miniGame` data. Put pure rules in `src/core`.
3. Add a scene key in `src/game/scenes/keys.ts`, a loader in `src/game/scenes/lazyScenes.ts` and a row in `MINIGAME_SCENES`. The contract test then covers it automatically.
4. Use `mountOverlay()` for DOM text, `uiFont()` for sizes, `onTeardown()` for every listener, and honour `miniInit.reducedMotion`.
5. Add the source file to `TEXT_SCALE_FILES` in `textScale.test.ts`, and a `*.test.ts` beside the game.
