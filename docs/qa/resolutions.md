# Resolution QA matrix (T-0210, T-0224)

## How to run

`corepack pnpm qa matrix --local` builds a `VITE_E2E=1` bundle, starts `vite preview` and its own headless Chrome (own profile, muted, killed by PID), then visits all 13 sizes (12 from T-0210 plus 5120x2880@1) below with `Emulation.setDeviceMetricsOverride` and a fresh load each. Per size it measures the title, the first story screen after New game, and the pause menu; at 390x844 also the settings panel and a mini-game screen (chapter 6 timing ring, seeded save). If the start-over confirm dialog appears (T-1416), the matrix answers it. The chapter opening card counts as the first story screen (T-1419). It prints a table (size, screen, Phaser buffer, ok or FAIL) and exits 0 when every row passes, 1 otherwise. Rules (`tools/qa/resolutions.ts`): the back canvas box equals the Phaser canvas box within 1 CSS px while it is visible; the Phaser buffer width is about CSS width x DPR (at least the 1280 design width, at most 2560, 16:9, at most 2560x1440 pixels); visible sections and the dialogue box lie inside the canvas box, while modal dialogs (`[role=dialog]`, `[role=alertdialog]`) only need to stay inside the window; in portrait (height above width) the dialogue box is a modal sheet (T-1506): it must lie inside the window and must not overlap the canvas picture, instead of lying inside the canvas box; visible buttons, inputs and links are at least 44x44 CSS px; while the back canvas is visible its pixel buffer is at most the Phaser buffer (within 2 px of it, or smaller): ThreeHost caps its pixel ratio at `THREE_MAX_PIXEL_RATIO` (2, T-1417), so the three buffer is smaller once Phaser's pixel ratio is above that, and never larger; no visible overlay or button leaves the window (T-0247). One extra case makes `getContext('webgl2')` return null and expects the Title to appear with no page error. Layout only: no fps, since SwiftShader is too slow. Add `--local` always on the laptop; the report is `report.json` under `~/.scratch/qa/`.

The tables below are the one-off T-0210 findings; the suite is the repeatable check. Its first run (2026-12-01) passed at every size, so the overlay, tap-size and rotate-hint failures listed under "Failures to fix" no longer reproduce on these three screens. The settings panel, mini-games and Big Bang were not re-measured by the suite.

Status: run once on 2026-11-30 against the dev server of branch `t-0210` (code at `df8ee1a`). Raw data: `~/.scratch/qa/res/matrix.json` (not in the repo). Re-run by repeating the method below.

Plan: the design space is a fixed 1280x720, Phaser in FIT mode, with a higher internal render scale `k` (`src/core/renderScale.ts`, plugin `src/game/renderScale.ts`). `k` is `displayWidth/1280*dpr`, clamped to 1..3, rounded up to 0.25, then lowered until the buffer is at most 2560x1440 pixels.

## Method

- Own headless Chrome (fresh profile, muted, SwiftShader GL), driven over the DevTools protocol. `Emulation.setDeviceMetricsOverride` sets size and DPR. A fresh load per size and per session, then a live resize check.
- Screens per size: title (the only screen with a three.js stage, `PlanetStage`), Big Bang, story, pause, settings, Zone mini-game (ch05 step 2) with pause, Dodge mini-game (ch01 step 4) with pause. Mini-games are reached by seeding a save and pressing Continue.
- Per screen: Phaser canvas buffer vs CSS box x DPR; three canvas box vs Phaser canvas box; every visible overlay element against the canvas box and the viewport; every visible button, input and link size.
- Memory: `renderer.info.memory` is not reachable (no handle on `window`). A proxy was used: counters on `WebGLRenderingContext` create/delete calls (buffers, textures, programs, framebuffers, renderbuffers, VAOs), taken on the title screen before entering a chapter and again after Exit to title. These count Phaser and three resources together.
- fps is not recorded: SwiftShader is too slow for it to mean anything.
- Screenshots (not committed) were taken at 2560x1440@1, 2560x1440@2, 390x844@3 and 844x390@3 and looked at.

## Results

Buffer = Phaser canvas pixel size. "Ratio" = buffer width / (CSS width x DPR). Ratio below 1 means the buffer is capped by the 2560x1440 budget; above 1 comes from rounding `k` up to 0.25 (and from the minimum `k` of 1). Same numbers on every screen of a size.

| Size @ DPR | Canvas CSS box | Phaser buffer | Ratio | Three canvas buffer | Three box = Phaser box |
|---|---|---|---|---|---|
| 1280x720 @1 | 1280x720 | 1280x720 | 1.00 | 1280x720 | yes |
| 1366x768 @1 | 1365.3x768 | 1600x900 | 1.17 | 1365x768 | yes |
| 1920x1080 @1 | 1920x1080 | 1920x1080 | 1.00 | 1920x1080 | yes |
| 1920x1080 @1.25 | 1920x1080 | 2560x1440 | 1.07 | 2400x1350 | yes |
| 2560x1440 @1 | 2560x1440 | 2560x1440 | 1.00 | 2560x1440 | yes |
| 2560x1440 @2 | 2560x1440 | 2560x1440 | 0.50 | 2564x1442 | yes |
| 3440x1440 @1 | 2560x1440 at x=440 | 2560x1440 | 1.00 | 2560x1440 | yes |
| 3840x2160 @1 | 3840x2160 | 2560x1440 | 0.67 | 3840x2160 | yes |
| 1024x768 @1 | 1024x576 at y=96 | 1280x720 | 1.25 | 1024x576 | yes |
| 768x1024 @2 | 768x432 at y=296 | 1600x900 | 1.04 | 1536x864 | yes |
| 390x844 @3 | 390x219.4 at y=312 | 1280x720 | 1.09 | 780x438 | yes |
| 844x390 @3 | 693.3x390 at x=75 | 2240x1260 | 1.08 | 1386x780 | yes |

Box position and size differences between the two canvases were 0.00 px on every screen. The three canvas is `visibility:hidden` on every screen except the title.

Live resize (no reload) from each size to 1280x720@1 and back: Phaser buffer and both boxes followed correctly in all 12 cases.

No page exceptions and no `console.error` in any run.

### Overlays against the canvas box

`#stage-frame` exists only while a mini-game is on (Zone and Dodge), and then equals the canvas box at every size. Zone and Dodge playfield overlays are inside it. Fusion, RatioMixer and TimingRing were not run here (T-0212 moves them).

Everything else is mounted in `#game` or `body` and is positioned against the window, not the canvas box. It is inside the canvas box only when the canvas fills the window (16:9 windows: 1280x720, 1366x768 within 1px, 1920x1080 at both DPRs, 2560x1440 at both DPRs, 3840x2160).

| Size | Elements outside the canvas box |
|---|---|
| 3440x1440 @1 | title section (full window 3440x1440), Menu button (x 3383..3432, canvas right edge 3000), Skip the Big Bang button, Big Bang caption bar (full width, y 1208..1267), privacy link |
| 1024x768 @1 | same set; dialogue box y 660..728 while the canvas ends at y 672 (box straddles the bottom letterbox edge); Menu at y 8..52 above the canvas top (96) |
| 768x1024 @2 | same set; dialogue box y 916..984, canvas ends at y 728 (188 px below the canvas); Menu y 8..52, canvas top 296; settings panel y 283..741 |
| 390x844 @3 | dialogue box y 717..804, canvas ends at y 531; Menu y 8..52, canvas top 312; pause panel y 309..535 |
| 844x390 @3 | Menu x 787..836, canvas right edge 768; dialogue box spans the full window width 0..844 (canvas 75..768) |

The Menu button and the privacy link are always fixed to the window corner, so they are outside the canvas box whenever there are letterbox bars.

### Button and control sizes (44 px minimum)

- Passes at every size: New game, Settings, Menu (49x44), Skip the Big Bang, Done, Resume, Exit to title, Toward star, Away from star, OK on the rotate hint.
- Fails at every size on the settings panel: the three checkboxes and three radios (text size normal, large, huge) are 24x24 px.
- Fails at every size: the Privacy link is 63x21 px.
- Size is the same CSS px at every window size (the DOM UI does not scale with the window). At 2560x1440 the Menu button therefore looks small next to the canvas art.
- 844x390 settings panel: the second checkbox and the Done button are outside the viewport (the panel is taller than 390 px) and no scrolling was tried.
- 390x844 portrait: the rotate hint (top, fixed) covers the Menu button (its right edge, x 333..382, y 8..52, is under the hint's OK button). Fixed since this snapshot (T-1503, T-1504): the hint is now at the bottom of the window.

### Memory (proxy, see Method)

Live GL object counts on the title screen: 13 buffers, 16 textures, 2 programs, 3 framebuffers, 0 renderbuffers, 1 VAO. After entering Zone or Dodge and leaving through Exit to title, the counts were identical to that baseline at all 12 sizes. After story and return to title (session A, New game then Exit to title), programs were 3 instead of 2 (+1) at all 12 sizes; every other count matched. Not yet known whether that program is a Phaser pipeline compiled on first use or a three.js program that is not released.

## Failures to fix (numbers above)

1. DOM overlays (Menu, dialogue box, title section, Big Bang skip and caption, pause and settings panels) are positioned against the window, not the canvas box: outside the canvas on 3440x1440, 1024x768, 768x1024, 390x844 and 844x390.
2. Settings checkboxes and radios are 24x24 px; Privacy link is 63x21 px (below 44).
3. 844x390: settings panel Done button is outside the viewport.
4. 390x844 portrait: the rotate hint covers the Menu button. Fixed since this snapshot (T-1503, T-1504): the hint now sits at the bottom of the window (`bottom` in `index.html`), so it no longer covers the Menu button.
5. 3840x2160 @1 and 2560x1440 @2: the Phaser buffer is 0.67 and 0.50 of the physical width because of the 2560x1440 budget. This is by design (the doc notes it). The three canvas was not capped the same way when these numbers were taken (3840x2160 buffer at 3840x2160@1; 2564x1442 at 2560x1440@2); since T-1417 the three buffer has its own cap, `THREE_MAX_PIXEL_RATIO` (2), also by design, and is never larger than the Phaser buffer. The two canvases can therefore differ in resolution, for example at 1920x1080@1.25 (2560x1440 vs 2400x1350), 768x1024@2, 390x844@3 and 844x390@3.
6. Title to story to title leaves one more GL program than before (+1).

## Not done

- `renderer.info.memory` itself (now reachable as `window.__tjProbe.memory()` in a `VITE_E2E=1` build; `qa context-loss` uses it).
- Fusion, RatioMixer and TimingRing overlays (`#game` append; T-0212).
- Real GPU fps (not measured here; layout only).
