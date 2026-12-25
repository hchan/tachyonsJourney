# UI scale and the overlay root

Why: DOM overlays must sit on the picture (the canvas box), not on the window. Letterbox bars and ultrawide windows otherwise push overlays off the picture (see `docs/qa/resolutions.md`).

## What exists

- `src/core/uiScale.ts` (pure, no DOM or Phaser):
  - `computeUiScale(cssWidth)`: `cssWidth / 1280` clamped to 0.75..3 (390 -> 0.75, 1280 -> 1, 2560 -> 2, 5120 -> 3). Bad input gives 1.
  - `HIT_CSS`: `max(44px, calc(2.75rem * var(--ui-scale,1)))`. Use for `min-width` and `min-height` of anything tappable.
  - `isPortraitPhone(width, height)`: true when `height > width` and `width < 600` (600 wide, a square and landscape are false; non-finite input is false).
  - `uiFont(rem)`: `calc(<rem>rem * var(--ui-scale,1))`. Use for `font-size`.
- `src/game/ui/uiRoot.ts`:
  - `uiRootFor(game)`: lazily creates the one `.ui-root` of a game (built on `createStageFrame`, so it follows the canvas box on Phaser `resize`, `orientationchange` and window `resize`). Later calls return the same element. Returns `{ el, sync }`.
  - The root is `pointer-events:none`; a child that needs clicks sets `pointer-events:auto`.
  - CSS variables `--ui-scale`, `--stage-w` and `--stage-h` are set on the root and on `<html>`.
  - `<html>` gets `data-portrait="true"` while `isPortraitPhone(innerWidth, innerHeight)` holds, re-checked on window `resize` and `orientationchange`; otherwise the attribute is absent. Style with `html[data-portrait="true"]`.
  - On the game's `destroy` event the node, the listeners, the `<html>` variables and `data-portrait` are removed.
  - It can be called before or after scenes start. `src/game/boot.ts` calls it for the sound captions and the win moment; the story, ending, result and wormhole scenes call it too.

## Touch and safe-area stage

- `index.html` sets `viewport-fit=cover` and keeps user zoom (no `user-scalable`, no `maximum-scale`; `src/game/ui/indexCss.test.ts`).
- `touch-action: none` is on `#game canvas` only, so pinch-zoom still works on DOM panels. `#game` has `overscroll-behavior: none` (T-1155, T-1158).
- `createStageFrame` (`src/game/ui/stageFrame.ts`) pads the frame once by `env(safe-area-inset-top|right|bottom|left)` (T-1160; `stageFrame.test.ts`). In-flow overlay children stay clear of a notch; absolute children (dialogue box, Menu button, Hint button, caption) are placed against the padding box, so their own insets are not doubled.
- Fixed dialog panels are centred against the viewport and are not padded by the insets. Not checked on a device.
- Dialogs sit inside `#game` (`z-index: 1`) and the Privacy link (`#privacy-link`, `z-index: 2`) is outside it, so the link is drawn over any dialog that reaches its corner. In a window up to 1023px wide or up to 575px tall, the link is therefore `visibility: hidden` while a modal dialog is shown (`role="dialog"` or `"alertdialog"` with `aria-modal="true"`, not `hidden`), and returns when it closes (T-1920; `index.html`, `src/game/ui/indexCss.test.ts`). Its box stays, so games that measure it are not affected. In larger windows nothing changes.

## Mini-game buttons in small windows

- In a window up to 1023px wide or up to 575px tall, "Hint" (`[data-hint-button]`) and "Keep going" (`[data-keep-going]`) sit in the top-left corner of the picture, level with the Menu button. This keeps them off the right end of the game picture (T-1841).
- In larger windows they stay at the top right, just under Menu, where `MiniGameScene` places them.
- The switch is one media query in `index.html`, with `!important` to beat the scene's inline styles (`src/game/ui/indexCss.test.ts`). It reads the window size, not the picture size. Tab order does not change.
- Games that keep words or the string clear of these buttons measure where they are, so they follow either corner.

## Portrait dialogue sheet

- With `html[data-portrait="true"]` the dialogue box is a bottom sheet: `position:fixed` to the window bottom (`left:0; right:0; bottom:0`), its top at `calc((100dvh + var(--stage-h)) / 2)` (the canvas is centred, so this is the band below it), no max width or height cap, bottom padding `max(0.75rem, env(safe-area-inset-bottom))`. The picture strip stays uncovered. (T-1505)
- `DialogueBox` adds one shared `<style data-dialogue-sheet>` to `document.head` (rule `PORTRAIT_SHEET_CSS`, `!important` to beat the inline landscape styles). It is counted per document and removed when the last box is destroyed. Landscape is unchanged.
- Other panels (opening and recap cards, mini-game panels) are not covered yet `(planned)`. Not checked on a device.

## Text size

- The player picks `textSize` in Settings: `normal`, `large`, `huge` or `max` (label "Biggest (200 %)"; `TextSize` in `src/story/types.ts`).
- `TEXT_SCALE` is defined in `src/core/save.ts` (re-exported from `src/core/settings.ts`) and maps them to 1, 1.25, 1.5 and 2. `textScale(size)` returns the factor.
- `applySettings` (`src/game/ui/applySettings.ts`) sets the `<html>` element's `font-size` to that percentage (100%, 125%, 150% or 200%) and writes `data-text-size` on it.
- `createShell` (`src/game/shell.ts`) calls `applySettings` at start, on every settings change and on an OS reduced-motion change.
- Because `rem` is relative to the root font size, `HIT_CSS` and `uiFont(rem)` grow with Text size as well as with `--ui-scale`.

## Title layout on short screens

Built by `buildTitleDom` in `src/game/scenes/TitleScene.ts` (T-1418, T-1840, T-1871, T-1872):

- The Title section fills its parent (the UI root, which follows the picture, or the canvas's parent without one). It is a flex column with `justify-content: safe center` and `overflow-y: auto`. When the content is taller than the section it scrolls vertically, and the heading stays reachable (plain `center` would push it off the top).
- In a window at least 1356 px wide and 763 px tall the buttons are one column. In a narrower or shorter window they are centred rows that wrap, and the section scrolls vertically when the rows do not fit.
- The switch is `TITLE_BUTTONS_CSS`, a `(max-height:762px), (max-width:1355px)` media list in a `<style>` element inside the Title section, so it goes when the section is removed. It reads the window size, not the section size.
- Why two limits: with a finished save (nine buttons) at normal text the column needs a 763 px tall picture. The 16:9 picture is as tall as the smaller of the window height and 9/16 of the window width, and 763 px of height takes 1356 px of width. The numbers must be measured again if a title button or the spacing changes.
- The switch does not count buttons, so a new player's shorter list also shows as rows in those windows.
- The button list has no height cap and sets no inline `flex-direction`, which would beat the style sheet. The list and each button have `max-width: 100%`, and button labels may wrap, so that no row is wider than the screen.
- Above normal text the section's scrolling area ends above the fixed Privacy link, so no button is ever drawn under it. `TITLE_LINK_CLEAR_CSS`, in the same `<style>` element, gives the section a transparent bottom border (the section's background still shows there). Its width is the link's height plus its 8 px offset, less the black band the 16:9 picture already leaves below itself: in a 16:9 or wider window that is 52 px or a little more, and in a tall enough window (1280x900, 1024x768) it is nothing. It does not look sideways, so a very wide window, where the link sits beside the picture, gives up the strip too. At these text sizes a screen that only just fitted can now scroll.
- `src/game/scenes/TitleScene.test.ts` checks only the styles and the style sheet text, on a fake document (it also works out the border's sum for a few window sizes). The real layout is checked by the `title` suite; `corepack pnpm qa matrix` measures the Title only at window heights of 720 px and up, and rejects buttons that need scrolling.
- `corepack pnpm qa title --local` (`tools/qa/suites/title.ts`, T-1855) seeds a finished save (all nine buttons) and loads the Title at 1920x763, 1366x769, 1920x762, 1280x900, 1024x768, 1366x720, 1280x720, 1280x700, 960x540, 900x506 and 640x360, at normal and largest text. It scrolls to the heading and to each button, then requires each to be whole and every button to be at least 44 px and hittable at its centre, edges and corners. At normal text the section must not scroll at all. Screenshots go to `<out>/title/`, with `-top` and `-bottom` shots where the section scrolls.
- At largest text, needing to scroll passes. A button under the Privacy link as the screen first appears, before any scrolling, does not.

## QA: textmax suite

- `corepack pnpm qa textmax --local` seeds a save with `settings.textSize: 'max'` and opens Pause, Settings, the chapter 12 choice (EndingChoice), Bonus games, Explore, Chapter select, the Fact book, the RecapQuiz (from Explore) and the TagQuiz (from the Fact book) at 1280x720 and 1024x768 in headless Chrome.
- `panelProblems(box, viewport, scroll)` in `tools/qa/suites/textmax.ts` (pure, unit-tested) passes a panel that sits inside the viewport, or is a scroll container (`overflow-y` auto or scroll, `scrollHeight > clientHeight`) whose buttons can be scrolled into view. Each problem is listed as `<panel> @ <width>x<height>: <what>`.
- It reports and never fixes CSS. RecapQuiz and TagQuiz are covered like the other panels; nothing is skipped.
- After the panels it opens every mini-game in `src/game/scenes/minigameMap.ts` at both sizes (`ch10.redshift` through the Bonus games panel) and measures it as it opens, after one miss, and with the miss panel open when the first miss is free. `ch12.game` has no miss, so only its opening state is measured. For the chapter 11 star game the suite stubs `Math.imul` in the page so that every hazard can be hit, then restores it.
- `layoutProblems(items, viewport)` (pure, unit-tested) reports text over text, text under a button, and a button that cannot be brought on screen. Items are the visible text lines and the buttons and links; visually hidden nodes, the canvas picture, parents of each other, and what the open miss panel covers by design are ignored. Text in a scrolling box counts only when scrolling cannot clear it. Overlaps of 3 px or less are ignored. Each problem is listed as `<game> @ <width>x<height> <open|miss|panel>: <what> [<screenshot>]`.
- The `KNOWN` list in `textmax.ts` is for failures that already have a ticket: they are printed but do not fail the run. Today its entries are all small-window faults that `textmax-small` finds. An entry names one open ticket and one problem, never a whole game: the unit test fails once its ticket is done, or when its problem pattern matches any text. The run points out an entry that matches nothing. An entry may name a window size (`size: '640x360'`); it then holds only there, and the same fault at another size fails the run. A screenshot of every failing state, known or not, is written to `<out>/textmax/` (panels as `panel-<name>-<size>.png`); `--shots` saves every state.
- The mini-game pass takes several minutes.

## QA: textmax-small suite

- `corepack pnpm qa textmax-small --local` opens the same mini-games at Text size 200 % at 640x360 (a 1280x720 window at 200 % zoom) and 900x506. It does not measure the panels, and is not part of the `textmax` run.
- Each game is measured as it opens, with the hint open (`hint`), after one miss and with the miss panel. Then it is opened afresh and won, and measured at once while the toast shows (`toast`) and 2.5 s later (`won`).
- The win goes through the game's own code. The suite finds the running scene among the page's objects (CDP `Runtime.queryObjects`; no test hook in the build). Spin, fusion, kitchen, barcode, colourpick, timing, fossils, ratio and force are played right through; dodge, hold zone, push zone, platformer, redshift and string first have their state set next to the end, so a progress count in a `won` screenshot may not be what a player would see.
- While a state is measured, the sound caption shows the longest words it could show there, then is put back. After a win (`toast` and `won`) that is the longest caption a mini-game can still be showing (`LONGEST_WIN_CAPTION`, the miss sigh); in the other states it is the longest caption in the game (`LONGEST_CAPTION`, a set-piece cue). The mini-game pass of `textmax` has no after-win states, so it always uses `LONGEST_CAPTION`. `textmax.test.ts` checks both against the cue data in `src/core/audio`.
- One overlap is allowed: the win line (`.win-moment`) over a greyed-out control (`:disabled` or `aria-disabled="true"`) and the words in it, counted as `readScreen` in `src/game/ui/WinMoment.ts` counts them. The game does this on purpose when there is no empty room (T-1867). The win line over live text or a live control, and any other text under a greyed-out control, are still reported.
- The check is the same `layoutProblems`, so it sees only DOM text and buttons. Art hidden under a panel, and a line scrolled out of sight in a scrolling box, need a look at the screenshots.
- `KNOWN` is shared with `textmax`. Screenshots go to `<out>/textmax-small/`; `--shots` saves every state.

## Usage

```ts
const root = uiRootFor(this.game).el;
button.style.minHeight = HIT_CSS;
label.style.fontSize = uiFont(1.25);
root.append(button); // button.style.pointerEvents = 'auto'
```

## Not done yet

- Story overlays, shell overlays and captions already sit in the root (`StoryScene.ts`, `boot.ts`, `SoundCaption.ts`; T-0242, T-0243). Moving the settings controls into it was dropped (T-0244).
