# UI scale and the overlay root

Why: DOM overlays must sit on the picture (the canvas box), not on the window. Letterbox bars and ultrawide windows otherwise push overlays off the picture (see `docs/qa/resolutions.md`).

## What exists

- `src/core/uiScale.ts` (pure, no DOM or Phaser):
  - `computeUiScale(cssWidth)`: `cssWidth / 1280` clamped to 0.75..3 (390 -> 0.75, 1280 -> 1, 2560 -> 2, 5120 -> 3). Bad input gives 1.
  - `HIT_CSS`: `max(44px, calc(2.75rem * var(--ui-scale,1)))`. Use for `min-width` and `min-height` of anything tappable.
  - `uiFont(rem)`: `calc(<rem>rem * var(--ui-scale,1))`. Use for `font-size`.
- `src/game/ui/uiRoot.ts`:
  - `uiRootFor(game)`: lazily creates the one `.ui-root` of a game (built on `createStageFrame`, so it follows the canvas box on Phaser `resize`, `orientationchange` and window `resize`). Later calls return the same element. Returns `{ el, sync }`.
  - The root is `pointer-events:none`; a child that needs clicks sets `pointer-events:auto`.
  - CSS variables `--ui-scale`, `--stage-w` and `--stage-h` are set on the root and on `<html>`.
  - On the game's `destroy` event the node, the listeners and the `<html>` variables are removed.
  - It can be called before or after scenes start. It is not called by `main.ts` yet; consumers call it.

## Usage

```ts
const root = uiRootFor(this.game).el;
button.style.minHeight = HIT_CSS;
label.style.fontSize = uiFont(1.25);
root.append(button); // button.style.pointerEvents = 'auto'
```

## Not done yet

- Story overlays, shell overlays and captions already sit in the root (`StoryScene.ts`, `main.ts`, `SoundCaption.ts`; T-0242, T-0243). Moving the settings controls into it was dropped (T-0244).
