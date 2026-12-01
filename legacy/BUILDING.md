# Legacy libGDX prototype (reference only)

Moved here on 2026-11-30 (git tag `legacy-libgdx-1.0` is the commit just before the move). Do not edit it, and do not try to build it: the Gradle 2.2 wrapper cannot download its distribution, and Gradle 2.2 cannot run on JDK 21.

## Layout

- `core/` holds all game code (`com.suitecompiletech.tachyonsjourney`). `desktop/`, `android/`, `ios/` and `html/` each hold only a launcher.
- All platforms read assets from `android/assets/` (sprite strips, libGDX `.p` particle files, Blender models, audio, fonts). `gimp/` has the `.xcf` art sources.
- `html/` is a GWT build with stripped-down copies of the font loading classes.

## Commands (from the build files and `.bat` scripts, never run on this Mac)

- Desktop: `./gradlew desktop:run` (working dir is `android/assets`). Jar: `desktop:dist`.
- HTML/GWT: `./gradlew html:superDev` for development, `html:dist` for production (output `html/build/dist`).
- `deployGAE.bat` and the GitHub Pages note in `build4Html.bat` are Windows-only leftovers.

## Flow of the prototype

`TachyonsJourneyGame` (a libGDX `Game` with a static `AssetManager`) switches screens with `doNewScreen(next, this)`. Chain: Title, BigBang, CosmicInflation, JourneyAcrossTime, Space, BlackHole. `create()` currently starts at `SpaceScreen`, and `BlackHoleScreen` transitions to itself. Assets load eagerly in `AssetManagerHelper`; fonts are FreeType-generated and cached in `FontHelper`.

The screens are a trailer-like prototype, not the chapter structure. Several behaviours depend on the frame rate (`x += timeSinceMillis/5`, per-frame scale multipliers); rebuild them on time or tweens instead of copying them.
