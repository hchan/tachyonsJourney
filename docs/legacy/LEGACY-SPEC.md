Covers what the player sees and hears in the libGDX prototype, so the Phaser 4 rewrite can match or improve it without reading Java. Source of truth: the Java under `legacy/core/src/` (screen, sprite, font, util), `legacy/android/assets` (effects, blender, audio), `README.md`, `trailer.txt`. Status: read from code at tag `legacy-libgdx-1.0`, never run on this machine; every number below was re-derived from the code (some by small scripts), not measured in a running game.

Related: [MIGRATION.md](MIGRATION.md) (concept map), [KNOWN-ISSUES.md](KNOWN-ISSUES.md) (what not to copy), [../../legacy/BUILDING.md](../../legacy/BUILDING.md).

## Conventions

| Item | Value |
|---|---|
| Reference screen | 1024 x 768 (desktop and GWT launchers both use it). `W` = 1024, `H` = 768. |
| Frame rate | Assumed 60 fps; no cap is set in the code. Per-frame increments are converted to per-second at 60 fps. |
| Coordinates | libGDX y points UP from the bottom-left corner. "Down" means y decreasing. |
| Clock | Screens time themselves with wall-clock milliseconds since `show()`; hydrogen and particles use frame `delta`. |
| Integer maths | Sizes like `W/10` are integer divisions: 102, 25 and 12 px. Fractions below are of 1024. |
| Caption look | Yellow, font Stoney Billy (`STONB___.TTF`, licence UNKNOWN). Black background everywhere. |
| Caption position | Horizontally centred; the text's top edge sits 3 text-heights above the bottom edge (a lower band). Title is the exception. |
| Caption size | The font is generated at the first size 16, 32, 64, ... whose text is wider than W, then scaled. Approximate widths (desktop path, measured with a font tool): Title peak 1.52 W (wider than the screen, clipped), THE BIG BANG 0.26 W, Cosmic Inflation 0.55 W, Journey 0.81 W, And Space 0.39 W, Escape Black Holes 0.37 W. The web build used a 72 px bitmap copy of the font, so sizes there differ. |
| 3D | Space and BlackHole only: perspective camera, vertical fov 75, at (0, 0, 7) looking at the origin, library-default near/far. Visible height at the origin is about 10.75 units. |

## Flow

| From | To | Trigger | Time at 60 fps |
|---|---|---|---|
| Title | BigBang | scale back to 0.1 | 3.05 s |
| BigBang | CosmicInflation | screaming tachyon height >= 0.9 H | about 13.2 s |
| CosmicInflation | JourneyAcrossTime | Tachyon sprite left edge >= W | 4.55 s |
| JourneyAcrossTime | Space | same | 4.55 s |
| Space | BlackHole | same | 4.55 s |
| BlackHole | BlackHole | same (a defect, see KNOWN-ISSUES) | 4.55 s |

Intended run: Title through one BlackHole pass is about 34 s (3.05 + 13.2 + 4 x 4.55), no input, no skip. `create()` actually starts at Space. `BlankScreen` (red background plus a library demo image) is never used.

## Shared: the Tachyon glide (CosmicInflation, JourneyAcrossTime, Space, BlackHole)

Same code pasted four times. A `TachyonWatching` sprite, 0.1 W square (102 px), glides down and right; the screen ends when its left edge reaches W.

| Quantity | Pixels | Frame-rate independent form |
|---|---|---|
| Start x | 115 | 0.1125 W |
| Start y (from bottom) | 564 | H - 0.2 W |
| x velocity | 200 px/s | 0.195 W per second |
| y velocity | -50 px/s | 0.065 H per second down |
| Exit | x >= 1024 at 4.55 s | y is then 337 (0.44 H), still on screen |

## Screens

### Title (3.05 s)

| t | What happens |
|---|---|
| 0 | "Tachyon's Journey" at scale 0.1, yellow, no sound. Top edge of the text at H/2, so it hangs below centre. |
| 0 to 1.52 s | Scale +0.01 per frame = +0.6 per second, 91 frames, peak about 1.01 (about 1.5 W wide: the text overflows the screen). |
| 1.52 to 3.05 s | Scale -0.01 per frame = -0.6 per second, 92 frames, until <= 0.1, then BigBang. |

### BigBang (about 13.2 s)

| t | What happens |
|---|---|
| 0 | `explosion.mp3` plays. `explosion.p` cloud starts at screen centre (512, 384) and runs 15 s. |
| 1.5 s | Caption "THE BIG BANG", scale 0.25, stays to the end. |
| 5 s | Music "Loving Everything I Find" starts once (never looped, never stopped). |
| 10 s | `tachyonScreaming.ogg` plays (volume 1, pitch 0.9). The `TachyonScreaming` sprite appears at centre, 0.1 W square, size m(t) = 1.0001 * 1.01^(60 t), about x1.82 per second, rotation = 90 degrees * m. It spins about 517 degrees while growing from 102 px to 0.9 H (691 px, m = 6.75). |
| about 13.2 s | 194 frames after 10 s: screen ends. |

Growth is `(ms/10000)` in integer arithmetic times 1.01: the factor is 1.01 until 20 s, so the x2.02 case is unreachable at normal frame rates. The scream sprite is stuck on frame 0 and drawn squashed into a square (frames are 600x800).

### CosmicInflation (4.55 s)

| t | What happens |
|---|---|
| 0 | Caption "Cosmic Inflation has begun", scale 0.5, shown throughout. Tachyon glide starts. Hydrogen A starts bottom-left (0, 0), hydrogen B top-centre (512, 768). |
| 0 to 4 s | A moves to the opposite corner (1024, 768) at (256, 192) px/s. B moves straight down to (512, 0) at 192 px/s. The screen ends before 4 s. |
| about 1.93 s | The red balls overlap near the centre (about 495, 371). Both hydrogens vanish; `hydrogenCollision.p` plays there; `mediumExplosion.ogg` plays (volume 1, pitch 0.9). Once only. |
| 4.55 s | Tachyon exits; JourneyAcrossTime. |

### JourneyAcrossTime (4.55 s)

Caption "Journey across time", scale 0.5. Tachyon glide. `stars.p` starts at screen centre at t = 0 and is drawn over the sprite. No new audio.

### Space (4.55 s)

Caption "And Space", scale 0.25. Tachyon glide. A yellow UV sphere ("terry") at the origin, radius 1.0 unit at start (node scale 100 times 0.01), not rotating. It grows x1.005 per frame = x1.35 per second with no limit, to radius about 3.9 (diameter about 73 percent of screen height) at 4.55 s. Lights as coded: ambient 0.8 (the 0.4 set in `show()` is overwritten every frame), white directional 0.8 from direction (-1, -0.8, -0.2). The second model (`sphere`) is updated but never drawn. Mouse orbit/zoom/pan is enabled (debug aid).

### BlackHole (4.55 s, then repeats)

Caption "Escape Black Holes", scale 0.25. Tachyon glide. The `blackHole` cone (purple, 0.58/0.43/0.8), scale 0.005 (about 1.8 x 4.6 x 1.7 units across before tilt, from the node scale), tilted 50.5 degrees about X, rotating 0.005 degrees per frame (0.3 per second, effectively still) while its z scale grows x1.005 per frame (x1.35 per second). Lights: ambient 0.4, directional 0.8 (same direction as Space). Mouse orbit enabled.

## Sprites

| Sprite | Sheet and frames | Drawn size | Behaviour |
|---|---|---|---|
| `TachyonWatching` | `tachyonWatching.png` 1600x400, 4 frames of 400x400, 0.1 s per frame | 0.1 W square | Intended: 4-frame loop. Actual: frame 0 for 1 s, frame 2 for 1 s, repeat (index in seconds passed as time). |
| `TachyonScreaming` | `tachyonScreaming.png` 2400x800, 4 frames of 600x800 | 0.1 W square, growing | Intended: 4-frame loop. Actual: frame 0 always. |
| `RedBall` | `redBall.png` 100x100 | 25 px (0.025 W) | Rotation constant 90.9 degrees (invisible, round). |
| `BlueBall` | `blueBall.png` 100x100 | 12 px (about 0.012 W) | Orbits the red ball's centre. |
| `HydrogenSprite` | red + blue ball | pair | Orbit below; red moves from its start to the opposite point (W - x, H - y) in 4 s. |

Hydrogen orbit (period 1 s): theta = (stateTime * 2 mod 2) * PI. Blue centre = red centre + (xR cos(theta) cos(tilt) - yR sin(theta) sin(tilt), -(yR sin(theta) cos(tilt) + xR cos(theta) sin(tilt))), xR = 80 (0.078 W), yR = 40, tilt = random 0 to 2 PI, fixed per hydrogen. Draw order: blue is drawn first (behind) while theta is between 0.5 PI and v * PI, v random 1.5 to 3.5 per hydrogen; otherwise blue is in front. For v above 2, blue stays behind for the whole second half-turn, so front/back is not geometric.

## Particle effects (libGDX `.p`, read from the files)

| Effect | Where | In plain words |
|---|---|---|
| `explosion.p` | BigBang, from 0 s | One 15 s emitter at a point. About 500 particles/s easing to about 200/s (max 10000 alive), each living about 15 s. Random direction, random top speed 20 to 200 px/s, constant until 56 percent of life then slowing to a stop. 32 px soft dot, very dark grey tint (about 10 percent), additive blend, fades in over the first 20 percent of life then stays opaque: a dim growing haze, brightest where it overlaps at the centre. |
| `hydrogenCollision.p` | CosmicInflation, at the collision | Orange-red (255, 31, 12) additive burst. Code sets duration to 1.5 s; emission ramps from 2000/s to zero by 16 percent of the duration (about 0.24 s), so it is a short pop. Random direction, speed 30 to 300 px/s, 10 px dots, life up to 4 s but alpha falls to about 2 percent by 39 percent of life. Visible roughly 1.5 to 2 s (estimate). |
| `stars.p` | JourneyAcrossTime, from 0 s | One 1 s emission of about 330 white stars, scattered up to 1000 px from the centre in x and y (only a fraction land in view). Each lives 5 to 10 s, grows from 0 to about 10 px by mid-life then shrinks to 0, fades in then out, spins, drifts left 10 px/s. Normal (not additive) blend. |

## Audio

| File | When | Settings |
|---|---|---|
| `explosion.mp3` | BigBang 0 s | default |
| `Loving Everything I Find.mp3` | BigBang 5 s, first run only | not looped, not stopped; licence UNKNOWN |
| `tachyonScreaming.ogg` | BigBang 10 s, first run only | volume 1, pitch 0.9, pan 0 |
| `mediumExplosion.ogg` | CosmicInflation collision | volume 1, pitch 0.9, pan 0 |

## Behaviour verdicts

| Behaviour | Verdict | Note |
|---|---|---|
| Title pulse 0.1 to 1.0 to 0.1 in 3 s | improve | Tween it; keep the peak within the screen; centre vertically; tap to continue. |
| Big Bang beats 0 / 1.5 / 5 / 10 s | keep | Data-driven beats; add fade, flash limits, skip (T-0024, planned). |
| Caption wording, yellow Stoney Billy | keep | DOM text; font licence must be cleared first. |
| Screaming tachyon x1.8 per second plus spin | keep | Frame-rate independent; animate all four frames; fix the aspect ratio. |
| Explosion, collision, stars particles | improve | Redo by eye; keep the feel (dim haze, short orange pop, twinkling field). |
| Tachyon glide 4.55 s | improve | One shared tween, not four pasted copies. |
| Hydrogen ellipse (80 x 40, 1 s, random tilt) | keep | Pure maths (T-0012, planned); make draw order follow the ellipse. |
| Two hydrogens meeting at about 1.9 s with burst and sound | keep | Core of the fusion idea (chapter 2). |
| Terry sphere and black-hole cone growing | improve | Bounded, uniform, time-based; three.js primitives. |
| Music first run only; global once-flags | drop | Scene-owned state; start audio after the first tap. |
| Mouse-orbit camera | drop | Debug aid. |
| BlackHole repeating itself; start at Space; BlankScreen | drop | Defects and dead code. |
| Trailer lines with no screen yet (faster than light, stars forming, other particles, great minds, dark forces, tug of war, meaning of life) | keep | Backlog from `trailer.txt`. |

## The 10 most valuable things to carry over

1. The Big Bang beat structure (0 / 1.5 / 5 / 10 s) and the scream-fills-the-screen finish.
2. The captions and their order (the trailer script), in yellow Stoney Billy if cleared.
3. Hydrogen orbit parameters: 80 x 40 ellipse, 1 s period, random tilt.
4. The approach and collision burst with sound at about 1.9 s.
5. The Title pulse (0.6 scale per second).
6. The 4.5 s down-right Tachyon glide as connective tissue between scenes.
7. The three particle moods: dim expanding haze, orange pop, twinkling stars.
8. The two-colour atom look: red 25 px, blue 12 px, ratio about 2:1.
9. Lighting values: ambient 0.4 and a 0.8 white key light from upper right front.
10. The audio cues: bang, music at 5 s, scream at pitch 0.9, medium explosion on collision.
