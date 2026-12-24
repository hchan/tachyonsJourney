---
id: T-1823
title: The platform games keep their words off the ledges
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: M
model: sonnet
depends: [T-1807]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
Seen in the T-1807 screenshots of `ch03.game`, at every text size. The intro, how-to-play, goal, ledge and stage lines run across the middle of the screen, on top of the moving ledges. White words on light purple ledges are hard to read. At the largest text, the first ledge and Garry are behind the words, so the child cannot easily see where to jump. The right half of the canvas is empty.

The free space differs between the two games. Work out each game's real ledge range from the level data and the movement and scrolling code, rather than hard-coding a number that fits one of them:
- `ch03.game` climbs. Its ledges look to stay within about x 160 to 620 of the 1280 px canvas, so the free space is on the right.
- `ch08.game` runs left to right. Its ledges look to sit around y 310 to 415 of 720 across the full width, so the free space is below them, between the Move and Jump buttons, or above them, under the mission line.

If the largest text cannot fit in a game's free space, keep the live message and the ledge line in view and let the rest scroll. If that still covers a ledge, say so in the report.

Also, from the T-1807 leak review: a window resize that moves the canvas without changing its size never reruns `fit()`, because `ResizeObserver` ignores position. For example, at large text, going from 1280x900 to 1280x720 leaves Jump under the Privacy link until the next message. Rerun `fit()` on the scale manager's `resize` event too, after the overlay has moved, and remove that listener on teardown.

## Acceptance
- [ ] A test that fails without the change: after a resize that only moves the canvas, Jump is clear of the Privacy link again.
- [ ] A restart test with `ResizeObserver` and `requestAnimationFrame` stubbed: after two restarts every observer is disconnected once, a pending frame is cancelled, and one `resize` listener is left.
- [ ] Screenshots of both games at normal and largest text, 1280x720 and 1024x768, at the start and after a miss: no text over a ledge, the flag or the player. The mission line is shared and may stay as it is.
- [ ] Every line can still be read. If the box is too tall it scrolls, as T-1807 made it, and a new live message is scrolled into view.
- [ ] The box stays clear of Menu, Hint, Jump and the Privacy link.
- [ ] Tests that fail without the change, including one that checks the text box against the ledges' full range of movement.
- [ ] `corepack pnpm qa textmax --local` reports nothing for `ch03.game` or `ch08.game` with their `KNOWN` lines taken out by hand (put them back; not in the commit).
- [ ] Gate green.

## Notes / DO NOT
- DO NOT move the ledges or change speeds, jump height or difficulty.
- Keep exactly one `aria-live="polite"` region, and do not change any wording.
