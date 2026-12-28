# Accessibility

Scope: the game's accessibility commitments (DOM text, reduced motion, flash limits, input, text size) and where each is enforced. Source of truth: `src/game` (scenes and `src/game/ui`), `src/core/bigbangBeats.ts`, `Settings` in `src/story/types.ts`, and [../CLAUDE.md](../CLAUDE.md). Status: current where a code path is named; the accessibility pass (T-0044) is done, and the `a11y-ux-reviewer` agent exists in `.claude/agents/`. No open decisions.

## Commitments

| # | Commitment | Status |
|---|---|---|
| 1 | Readable text is DOM text, not canvas text (screen readers, browser zoom) | current |
| 2 | Respect `prefers-reduced-motion` and the in-game setting | current; live change is per scene (see [REDUCED-MOTION.md](REDUCED-MOTION.md)) |
| 3 | Flashes stay at or under 3 per second; no large saturated red flashes; fade, never cut | current: no scene shows a flash today (the Big Bang's glow rises once; see Flashes) |
| 4 | Every scene can be played with keyboard, mouse or touch | current for every mini-game (see Input); title, dialogs and the Fact book are keyboard-operable |
| 5 | Text size can be raised (`normal`, `large`, `huge`, `max`, label "Biggest (200 %)") | current: the Settings panel sets it and the root `font-size` follows; the dialogue box follows through the root rem; `DialogueBox` has no text scale option of its own |
| 6 | Colour is never the only cue | current where audited (see Colour cues); not every scene has a test |
| 7 | Text contrast at least 4.5:1 | current for DOM text boxes with an explicit background (`contrastRatio` in `src/core/contrast.ts`, checked by `src/game/ui/contrast.test.ts` against the colours in the source). Title screen text over the canvas is out of scope |
| 8 | Nobody loses for good: retry, hint, then skip | current ([GAME-DESIGN.md](GAME-DESIGN.md)) |

## DOM text

Every readable string is a DOM node over the Phaser canvas.

| Surface | Code | Notes |
|---|---|---|
| Title and buttons | `TitleScene` (`h1`, `button`) | Focus moves to Continue, else New game |
| Dialogue | `src/game/ui/DialogueBox.ts` | The box is a focusable `role="button"` named "Dialogue". The whole line goes into an `aria-live="polite"` region that is a sibling of the box, not inside it, so a screen reader still reads it. The region is added empty and filled one tick (a 0 ms timer) after each line starts, because text already present when a region appears is often not announced; this is how the first line gets read. The typewriter copy is `aria-hidden`. A hidden copy of the current line (`dialogue-box__copy`) and the hint "Press Enter or Space, or tap, to continue." are both linked by `aria-describedby`, so focusing the box reads the line again, then the hint. Tested in `DialogueBox.test.ts` and `screenReaderChapter.test.ts` |
| Fact cards | `src/game/ui/FactCardView.ts`, `ResultScene` | Visible tier label ("Established", "Best idea", "What if") plus a visible one-line meaning (for example "The best explanation we have so far."). It is plain text, not a tooltip. Under the card sits a persistent `p#fact-position-N` (`aria-live="polite"`, `aria-atomic="true"`) whose text changes per card ("Fact 2 of 3"); the Next or Continue button is `aria-describedby` that line, so the position is announced (T-1095) |
| Sound captions | `src/game/ui/SoundCaption.ts` | A `role="status"` line at the top centre, above the dialogue box. It shows what a cue sounds like, at most one per second, and clears after 3 s. A game can ask for it beside the Menu button instead (`askCaptionAside`); only the two platform games do (`PlatformerGame.ts`): both at the largest text size, and `ch03.game` also in a picture shorter than 460 px per unit of text size (460 normal, 575 large, 690 huge), where a centred line would cover the flag or its ledge. Beside Menu at the largest text, a short frame also stops the caption's font short, 16 px at the smallest. `WormholeScene` has its own rule: where the centred line would cover the heart or the story words, or, in a stage shorter than 270 px, would run into Skip, the caption goes to the bottom, under the story words and left of the Privacy link: one line of 16 px letters, or down to 12 px in a thinner box where the stage is very small; in a stage shorter than 270 px where one 12 px line does not fit, two 12 px lines. Where none of these fits, it stays at the top centre. In a stage shorter than 270 px, story words that would start above the bottom of Skip, or lie under the Privacy link, also move: they start just below Skip, in letters no larger than 48 px and as small as 12 px, chosen to leave the caption room below them, and stop left of the link where they would reach down to it |
| Set-piece caption and Skip | `BigBangScene`, `WormholeScene` | Caption is `role="status"`; Skip is a button at least 44 px tall and wide (`HIT_CSS`, grows with `--ui-scale`), named "Skip the Big Bang" or "Skip the wormhole". Skip takes focus when shown and releases it (`blur`) before it is removed, so focus never drops onto a removed node (T-1094) |
| Epilogue cards | `src/game/ui/EpilogueCards.ts` | A `details` with `role="group"` named by its heading ("Other ways the universe might end"), holding a list. Each item is named "title, tag, found state"; the tag and state spans are `aria-hidden` so they are not read twice (T-1096) |
| Mini-game messages | `FusionGame`, `PlaceholderMiniGame` | Fusion hints sit in an `aria-live` region; the placeholder shows mission and how-to-play as plain `p` text |
| Keep going (after a win) | `MiniGameScene` | A button named "Keep going", at least 44 px tall and wide (`HIT_CSS`, grows with `--ui-scale`), where Hint was: at the top right in larger windows, and in the top-left corner in windows up to 1023px wide or up to 575px tall ([UI-SCALE.md](UI-SCALE.md#mini-game-buttons-in-small-windows)). It takes focus after a win. For a win behind a modal dialog, it takes focus once the last dialog closes, and the 800 ms wait starts again then; a press is ignored while a dialog is open. It is `aria-describedby` the game's live line, and in the fossil game the science fact too, so moving focus does not lose them; the button is not itself a live region. The win is reported and saved only when it is pressed (`keepGoing.contract.test.ts`, see [KEYBOARD.md](KEYBOARD.md#after-a-win)) |
| Ending | `EndingScene` (`section role="region"`, `h1`, `p`) | Static, no animation |
| Ending choice | `EndingChoiceScene`, `src/game/ui/EndingChoicePanel.ts` | A labelled `region` with a `group` of option buttons (`aria-pressed`, at least 44 px). The teach card sits in a polite `role="status"` region and takes focus when picked, so a screen reader reads it. Continue appears after a pick. No timer. [ENDINGS.md](ENDINGS.md) |
| Endings found list | `src/game/ui/EndingsFoundList.ts` | A labelled `region`; the summary ("2 of 5 endings found") is a polite `role="status"`. Unfound endings read "Not found yet" |

## DOM panel contract

Every `open*Panel(doc, host, opts)` dialog must meet this contract. `src/game/ui/panels.a11y.contract.test.ts` checks it for Feedback, WordBook, Discoveries, FactBook, CosmicCalendar, Credits, Settings, ChapterSelect, TagQuiz, Explore, RecapQuiz, BonusGames, Friends and ConfirmDialog (root `dialog` or `alertdialog`), and checks PauseMenu with one Escape (`escapeToggles`: Escape also opens that menu, so the check is close once, DOM removed, focus back on the opener). EndingChoicePanel is not checked: it is an inline region, not a dialog. The test proves the check fails on a made-up panel with an unnamed button. A panel that fails goes in the test's `KNOWN_GAPS` table with its reason checked. Today it is empty.

1. The root has `role="dialog"` and a label (`aria-label`, or `aria-labelledby` pointing at a heading inside the panel).
2. Every `button` has an accessible name (text, `aria-label` or `aria-labelledby`).
3. Focus starts on an element inside the panel.
4. Tab (and Shift+Tab) keeps focus inside the panel and wraps back to the start.
5. Escape closes the panel once (`onClose` called once, a second Escape does nothing), removes its DOM from the host and gives focus back to the opener.

A panel that fails gets its own ticket; do not weaken the test.

## Reduced motion

The shell resolves reduced motion once (saved setting, else the OS `prefers-reduced-motion: reduce` query) and puts it in the Phaser registry key `REDUCED_MOTION_REGISTRY_KEY` (value `'reducedMotion'`, `src/game/reducedMotionRead.ts`; `shell.ts` sets it). Scenes read that key, falling back to the OS query.

| Scene | With reduced motion |
|---|---|
| `TitleScene` | Title holds full size, no pulse (`titleScale`) |
| `StoryScene` | Stars do not twinkle; `DialogueBox` shows the full line at once, no typewriter. The scene listens to the registry key, so a change during a story applies at once: turning it on finishes a line that is still typing |
| `BigBangScene` | No growth or spin; the sound cues use their quieter, slower-fading `reducedLayers` (`src/core/audio/bigbangCue.ts`); the glow rises over 1200 ms, there are no sparks, and the scream fades in |
| Mini-games | `MiniGameScene.init` sets `MiniGameInit.reducedMotion` to the saved `Settings` value OR the registry key, so OS reduced motion reaches mini-games |

### Known gaps

No known gaps. Which scenes react to a live reduced-motion change is listed per scene in [REDUCED-MOTION.md](REDUCED-MOTION.md).

- The Settings panel (`src/game/ui/SettingsPanel.ts`) has a "Less motion" checkbox that saves `Settings.reducedMotion`; the registry value (saved setting OR the OS preference) is what reaches mini-games. The panel notes when the OS already asks for less motion.
- The text size setting scales the root `font-size` (`src/game/ui/applySettings.ts`), so rem-based DOM text follows. The `DialogueBox` font size is rem-based (`uiFont`), so the story dialogue scales through the root `font-size` once, and an open beat follows a live change (the shell re-applies settings on every change). There is no separate dialogue scale in the registry: a second scale would make the dialogue grow twice.

## Settings panel

`openSettingsPanel` (`src/game/ui/SettingsPanel.ts`) is a labelled dialog opened from the Title (Settings) and from the in-game Menu. Controls: Less motion, Text size (Normal, Large, Huge, Biggest (200 %)), Sound, Music, Sound effects, Volume (0-100, step 5), High contrast and Plain font (easier to read). Every control and the Done button is at least 44 px (`HIT_CSS`, grows with `--ui-scale` and text size). The Done row is sticky at the bottom, so it stays reachable when the panel scrolls. Changes apply at once and are saved. Details: [PLAYER-SHELL.md](PLAYER-SHELL.md).

## Focus and high contrast

- `index.html` gives buttons, `[tabindex]`, `[role="button"]`, links, inputs, the dialogue box and the privacy link a 3 px yellow (`#ffe14d`) outline with a 2 px offset on `:focus-visible`. Two elements take focus from script and show no ring at normal contrast: the ending screen's title (`h1`, `EndingScene.ts`), focused so that the screen opens at the top, and the mini-game mission line (`p`, `MiniGameScene.ts`), focused when a finished game hides the control that had focus (after a win, focus then goes on to the Keep going button, at once or, with a modal dialog open, once the last dialog closes; that button has the same `:focus-visible` ring as other buttons). Both have `tabindex="-1"`, so neither is a Tab stop, and neither can be pressed.
- High contrast sets `data-high-contrast="true"` on the page. Then sections, the dialogue box, sound captions, buttons and dialogs get a black background and white text, buttons get a 2 px white border, and the focus ring stays yellow.
- A mini-game's code can arrive after the player has opened the Menu, so the game is built behind a modal dialog (`MiniGameScene.ts`). The dialog keeps the focus. The control the game asked to focus gets it once the last dialog closes: Escape or Resume in the Menu, Done or Escape in Settings opened from the Menu, or closing the Fact book opened from it. Exit to title drops the request. An Enter still held from closing the dialog does not press that control (next point). With no dialog open, the game takes the focus at once. Tested in `MiniGameScene.test.ts`.
- While a mini-game is up, a click or tap beside an open dialog does nothing: the game's buttons ("Try again", "Skip for now", the hint's "Close" and the on-screen controls) and its picture cannot be pressed, and the focus stays in the dialog. A clear sheet over the page, under the dialog, takes the press (`index.html`, `shieldDialogs` in `src/game/ui/modalOpen.ts`); it adds no dimming, and it goes when the dialog closes. It covers dialogs placed directly in the game box, such as the Menu, Settings, the Fact book and the Exit question, not the chapter opening card. The Title screen does the same (T-2083): beside an open dialog opened from the Title, such as Settings or the Fact book, a click or tap does not press the Title's buttons, and the focus stays in the dialog. The Privacy link sits above the game box: in larger windows it still works beside a dialog, and small windows hide it while one is open. Tested in `modalOpen.test.ts`, `MiniGameScene.test.ts` and `TitleScene.test.ts`.
- An Enter still held as the in-game Menu closes (Resume, Done in Settings, Close in the Fact book, or Yes on Exit to title) presses nothing when the focus goes back to a control, whether the game was already loaded or not. `PauseMenu.ts` drops the held key's repeats until it is let go, another key goes down, the window loses the focus or the tab is hidden. The next press works as usual. A held Space needs no guard: a button acts on Space only when the key is let go. Tested in `PauseMenu.test.ts`.

## Flashes (photosensitivity)

The limits live as constants in `src/core/bigbangBeats.ts` and are unit tested. The Big Bang no longer flashes (T-2060): its only brightening is the glow, one 450 ms rise (1200 ms with reduced motion), and `src/game/scenes/setpieces/BigBangScene.flashRate.test.ts` measures what is drawn to check it.

| Constant | Value | Meaning |
|---|---|---|
| `MAX_FLASHES_PER_SECOND` | 3 | Cap from WCAG 2.3.1 "three flashes" |
| `MIN_FLASH_GAP_MS` | 335 | `ceil(1000 / 3) + 1`, enforced by `canFlash()` |
| `FLASH_COLOUR` | `0xfff0d0` | Warm white, never saturated red |
| `FLASH_PEAK_ALPHA` | 0.55 | Peak alpha, used only inside `flashAlpha()`; never fully opaque |
| `FLASH_FADE_MS` | 900 | Every flash fades out; no hard cut |

No scene shows a flash today, and no scene calls `canFlash()` or `flashAlpha()`. `src/core/audio/bigbangCue.ts` uses `FLASH_FADE_MS` as the length of each bang's tail, and `BigBangScene` uses it only for the fade of its caption. `FLASH_PEAK_ALPHA` is used only inside `flashAlpha()`, and no game code uses `FLASH_COLOUR`. `MAX_FLASHES_PER_SECOND` sets `MIN_FLASH_GAP_MS`, which only `canFlash()` reads, so neither limits anything in the game today. The helpers and constants are kept for any new flash. For the chapter 12 wormhole, `WormholeScene.test.ts` (T-2091) measures the drawn picture to check that nothing brightens the whole of it.

Rule for any new flash anywhere in the game: it must reuse `canFlash()` and these constants, and with reduced motion it must peak at about a third of its full-motion alpha and rise and fall smoothly, as `flashAlpha()` does. `src/game/photosensitivity.test.ts` enforces the rule by scanning the non-test files of `src/game`: it fails on a camera flash or shake, an alpha tween that repeats faster than 500 ms per leg, and a saturated red fill, unless the file is in its allowlist, and every allowlist entry must name `canFlash` or reduced motion. The allowlist is empty today. The win sparkle (`src/game/minigames/winSparkle.ts`, used by every mini-game except Fusion: `DodgeGame`, `PlatformerGame`, `ColourPickGame`, `ZoneBandGame`, `TimingRingGame`, `RatioMixerGame`, `SpinPairGame`, `StringGame`, `RedshiftGame`, `StarKitchenGame`, `StarBarcodeGame`, `FossilLayersGame` and `ForceGame`; Fusion keeps its own burst; `winSparkle.contract.test.ts` checks this) is white, fades within 1 s and does not flash; with reduced motion it is one spark that fades in place.

## Colour cues

- Colour pick (`ColourPickGame.ts`): each particle is a button with an `aria-label` and a distinct SVG shape (`SHAPE_PATHS`) with a white stroke; the how-to-play text says Garry is the only star-shaped particle. Colour is not the only cue.
- Fact cards and the Fact book (`FactCardView.ts`, `FactBookPanel.ts`): the tier is written in words, with a legend, never only a colour.
- Zone band (`ZoneBandGame.ts`): the teal band has two white edge lines, and "In the zone", the hint and a miss are live-region text. Tested in `ZoneBandGame.test.ts`.
- String (`StringGame.ts`): a reached bead gets a white ring and a bigger disc, with the bead count and bead text in the live region. Tested in `StringGame.test.ts`.
- Platformer (`PlatformerGame.ts`): the goal ledge has a flag and a text note, and a fall is live-region text. Tested in `PlatformerGame.test.ts`.
- Dodge (`DodgeGame.ts`): the progress bar grows and win or tired is live-region text. The range ring (ch01 variant) is thick (6 px) when in range and thin (2 px) when out, not only green or amber, and a slowed player gets a static white halo ring, not only the fade. No pulsing, so reduced motion needs no change. Tested in `DodgeGame.test.ts`.
- Star kitchen (`StarKitchenGame.ts`): the picked tile shows a "✓ " prefix and a 4 px dashed white outline, and its `aria-label` ends with ", picked", so a pick is not shown by colour alone. Tested in `StarKitchenGame.test.ts`.

## Input

Every button made in `src/game` must be sized to at least 44 px: `src/game/ui/hitTarget.contract.test.ts` counts buttons against sizing sites per file (comments ignored) and fails on a file with more buttons than sites. No mouse-only or touch-only listeners: `src/game/minigames/pointerOnly.contract.test.ts` fails on them (T-1157). After a miss, focus moves to Hint after Try again and a keyboard Skip sends one skipped result; see [KEYBOARD.md](KEYBOARD.md#after-a-miss). After a win the game waits for Keep going: Enter, Space, a tap or a click presses it, only a press that starts at least 800 ms after the win (or, for a win behind a dialog, after the last dialog closes) counts, and nothing moves on by itself; see [KEYBOARD.md](KEYBOARD.md#after-a-win). Every mini-game can be won with the keyboard alone, not only skipped: `src/game/minigames/keyboardWin.contract.test.ts` runs a key script per scene and fails a pointer-only game (T-1343); see [KEYBOARD.md](KEYBOARD.md#winning-by-keyboard-alone).

| Input | Where it works |
|---|---|
| Tap or click | Everywhere |
| Enter or Space | `DialogueBox` (first finishes the line; once it is done, a press (click, Enter or Space) scrolls down to any words still below the box, keeping the last line read at the top, before it moves on; a held key's repeat events are ignored, so holding does not skip lines); DOM buttons |
| Tab focus | DOM buttons; `DialogueBox` takes focus when shown; every focused control has the yellow ring |
| Chapter opening card | `ChapterOpeningCard` has one focusable control, Continue. Tab and Shift+Tab keep focus on it |
| Escape and Tab in dialogs | Settings, Pause menu, Confirm, Chapter select, Credits and Fact book are `aria-modal` dialogs; Escape closes them and Tab stays inside (`src/game/ui/*Panel.ts`, `ConfirmDialog.ts`, `PauseMenu.ts`) |
| Bonus games panel | `openBonusGamesPanel` (`src/game/ui/BonusGamesPanel.ts`) is an `aria-modal` dialog labelled by its heading. Focus starts on the intro content block (`tabindex="-1"`). Tab and Shift+Tab cycle through that block, each Play button and Close, and wrap. An unlocked game has a Play button named "Play <mission>"; a locked game is plain text ("Unlocks when you finish Chapter N") with no button. Escape or Close closes it once, calls `onClose` and returns focus to the opener. Play removes the panel without `onClose`, then calls `onPlay` once. Buttons are at least 44 px (`HIT_CSS`). No motion |
| Friends panel | `openFriendsPanel` (`src/game/ui/FriendsPanel.ts`) is an `aria-modal` dialog labelled by its heading. Focus starts on the content block (`tabindex="-1"`). Tab and Shift+Tab cycle through that block and Close, and wrap. Escape or Close closes it once, calls `onClose` and returns focus to the opener. The Close button is at least 44 px (`HIT_CSS`) |
| Recap quiz panel | `openRecapQuizPanel` (`src/game/ui/RecapQuizPanel.ts`) is an `aria-modal` dialog labelled by its title. The question and the choice buttons sit in labelled `group`s. The explanation after an answer is in a polite `role="status"` region, so it is read without moving focus; focus goes to the first choice, then to Next (or Finish) after an answer, and to Close at the end. Tab and Shift+Tab cycle through the visible choices, Next when shown, and Close. Answered choices get `aria-disabled="true"`. Escape or Close closes it once and returns focus to the opener. No timer, so nobody can lose |

Mini-game keyboard controls, one row per scene class in `MINIGAME_SCENES` (copied from [KEYBOARD.md](KEYBOARD.md#mini-games), which lists the ids and the held-key behaviour). Each mini-game also has a pointer or button path.

| Mini-game | Keys | Source |
|---|---|---|
| Spin pair | ArrowUp, ArrowDown, ArrowLeft, ArrowRight (answer with that spin; once per press) | `spinpair/SpinPairGame.ts` |
| Dodge | Arrow keys (steer; holds) | `dodge/DodgeGame.ts` |
| Fusion | H, L (once per press) | `fusion/FusionGame.ts` |
| Star kitchen | Arrow keys move between tiles; Enter or Space picks; Escape puts a picked tile back | `kitchen/StarKitchenGame.ts` |
| Platformer | Left or A; Right or D; Space, Up or W (on-screen buttons at least 44 px, 72 px by default) | `platformer/PlatformerGame.ts` |
| Colour pick | 1, 2, 3, 4, 5, 6 pick that particle (once per press); Enter or Space on a focused button | `colourpick/ColourPickGame.ts` |
| Star barcode | 1, 2, 3, 4 toggle an element; Enter checks the answer | `barcode/StarBarcodeGame.ts` |
| Zone band | Hold mode: Left, Right arrows. Push mode: Left or Down, Right or Up for strength, Enter or Space to fire (focused buttons keep Enter and Space, T-0399) | `zone/ZoneBandGame.ts` |
| Timing ring | Space (once per press) | `timing/TimingRingGame.ts` |
| Ratio mixer | M, N; E, R; Enter (also DOM buttons, 44 px) | `ratio/RatioMixerGame.ts` |
| Force | 1, 2, 3, 4, 5, 6 pick that push; ArrowUp or ArrowLeft, ArrowDown or ArrowRight move focus | `force/ForceGame.ts` |
| Redshift | ArrowLeft, ArrowRight move the selected card; Enter checks | `redshift/RedshiftGame.ts` |
| Fossil layers | ArrowUp or ArrowLeft, ArrowDown or ArrowRight move focus; Enter or Space picks | `fossils/FossilLayersGame.ts` |
| String path | ArrowUp, ArrowDown bend the string; Space or Enter tugs; S skips the opening | `string/StringGame.ts` |

The other screens (ending choice, ending screen) are in [KEYBOARD.md](KEYBOARD.md): in the ending choice, focus starts on the first answer; on the ending screen it starts on the title, so the screen opens at the top, and the first Tab goes forward into the screen's controls; closing the journey card focuses "Try another ending". Tab moves between controls, Enter or Space presses (`EndingChoicePanel.ts`, `scenes/EndingScene.ts`).

**X1 (decided):** there is no one-button mode (see Decided).

## Audio

The Big Bang plays sound once the browser unlocks audio on the first tap. When the tab is hidden the sound is suspended, and it resumes when the tab is visible again if Sound is on (`onVisibility` in `src/game/shell.ts`). The Settings panel has Sound, Music and Effects toggles and a Volume slider (`SettingsPanel.ts`). The old scream is now a soft rising whoosh, captioned on screen. Nothing important is said only in sound: every line is on screen.

## Fact book

`openFactBookPanel` (`src/game/ui/FactBookPanel.ts`) is a labelled `aria-modal` dialog (`aria-labelledby`), opened from the Title screen's "Fact book" button (`TitleScene`). It has a legend of the three tiers in words, an empty-state message, and a scrollable list region that is itself focusable (`tabindex="0"`, `role="region"`) so keyboard users can scroll it. Escape closes it, Tab is trapped inside, and focus goes back to the opener.

## Text size

The Settings panel sets `Settings.textSize`; `applySettings` writes `font-size` on the root (100%, 125%, 150% or 200% from `TEXT_SCALE`, defined in `src/core/save.ts` and re-exported from `src/core/settings.ts`) and `data-text-size`. Rem-based DOM text follows, including the dialogue. Nothing writes a `textScale` registry key, on purpose: `src/game/shell.test.ts` asserts the key is absent, because a second scale would make the dialogue grow twice. The old T-0377 note asking for that key is therefore not a gap.

## Gaps found

Found by a read-only audit of `master` on 2026-12-01 (T-0044). At the time no `a11y-ux-reviewer` agent existed, so this audit was by reading code and tests, not a reviewer verdict; the agent now exists (T-1751).

1. **Contrast test covers too few surfaces (fixed).** `src/game/ui/contrast.test.ts` now covers the Fact book, PauseMenu, ChapterSelectPanel, CreditsPanel, ConfirmDialog, SoundCaption and the mini-game overlays.
2. **Live reduced-motion change is partial.** It is per scene; see [REDUCED-MOTION.md](REDUCED-MOTION.md) for which scenes react live.
3. **Fact book is only reachable from the Title (fixed).** The Pause menu has a "Fact book" button (`PauseMenu.ts`).
4. **Colour-only cues in Zone band, Dodge, String and Platformer art (fixed).** Tests cover Zone, String, Platformer and Dodge (progress, end states, range ring width and the slowed halo; see Colour cues).
5. **No recorded `a11y-ux-reviewer` verdict.** The agent now exists (`.claude/agents/a11y-ux-reviewer.md`, T-1751), but no verdict has been recorded yet; run it on the next accessibility pass.

## Decided

| Id | Question | Decision and evidence |
|---|---|---|
| X1 | One-button mode for every mini-game | No. A skip after 2 misses, "Try it easier" and keyboard-only wins cover it (`src/game/minigames/keyboardWin.contract.test.ts`). Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| X2 | Should the reduced-motion setting start from the OS value | No. The saved setting starts off, and the OS preference is read and OR-ed in live (`resolveReducedMotion` in `src/core/settings.ts` (lines 36-38); `readOsReducedMotion`, `watchOsReducedMotion` in `src/game/ui/applySettings.ts`), so the OS can only add calm. Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| X3 | Read-aloud text | No text-to-speech; rely on the screen reader, because some browser voices use the network. Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| X4 | Dyslexia-friendly font option | An opt-in "Plain font (easier to read)" checkbox in Settings (`plainFont`, default off, saved). It sets `data-plain-font` on the page root (`src/game/ui/applySettings.ts`), and `displayFontStack()` in `src/game/ui/fonts.ts` then returns a sans-serif stack (Verdana, Arial) instead of the serif stack. Text switches font the next time it is drawn. Body text uses Georgia, then a serif fallback (`bodyFontStack()`), and titles and speaker names use the same serif stack unless Plain font is on. (T-1670) Decided 2026-12-19 under the owner's autonomy rule; owner may veto. That decision named the Tangerine script font as the title font; T-2065 replaced that part: Tangerine was downloaded but never shown, so it is gone and titles keep the serif look players already had |
| X5 | Minimum timing window | Already in code: the gentle mode window never narrows below 300 ms (`GENTLE_MIN_WINDOW_MS` in `src/core/timingRing.ts` (lines 13-14), T-0998). Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| X6 | Fact-card tier hint | Always shown (`src/game/ui/FactCardView.ts` (line 15)). Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| X7 | Focus ring in every mode | The same yellow ring in normal and high contrast (`index.html:99-110`). The ending screen's title and the mini-game mission line take focus from script and show no ring at normal contrast, see [Focus and high contrast](#focus-and-high-contrast). Decided 2026-12-19 under the owner's autonomy rule; owner may veto |

## Related

- [AUDIENCE.md](AUDIENCE.md): who the game is for.
- `.claude/rules/three-render.md`: 3D rules, including motion.
- The full accessibility and photosensitivity pass (T-0044) is done: parts A-F landed as T-0340 to T-0346.
- The `a11y-ux-reviewer` agent that pass names exists (`.claude/agents/a11y-ux-reviewer.md`); run it and record its verdict (see Gaps found).
