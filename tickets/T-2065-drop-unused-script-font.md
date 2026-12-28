---
id: T-2065
title: Titles keep the plain serif look and the unused script font goes
kind: bug
status: ready
chapter: none
parent: T-1933
priority: normal
size: M
model: sonnet
depends: [T-2053]
files: [src/game/scenes/PreloadScene.ts, src/game/scenes/PreloadScene.test.ts, src/game/ui/fonts.ts, src/game/ui/fonts.test.ts, src/game/ui/ui.test.ts, src/game/assets.ts, src/story/types.ts, public/assets/LICENSES.md, public/assets/fonts/, docs/ACCESSIBILITY.md, docs/UI-HELPERS.md, docs/ASSET-LICENSES.md]
---

## Goal

`PreloadScene.ts:39` has its own `loadFonts()` that registers the fonts under the manifest keys (`tangerineRegular`,
`tangerineBold`), while all display text asks for "Tangerine". So Tangerine is downloaded but never shown: titles and
speaker names use Georgia or another serif, unless Tangerine is installed on the machine.

Decided by the main session (told to the owner, open to veto): keep the look players have now. Script letters are harder
for ages 9 to 13 to read, and every layout was tuned with the serif font. Stop loading Tangerine and remove it.

## Acceptance

- [ ] No display font stack names Tangerine; `displayFontCss()` still reads `--tj-display-font`, so the "Plain font"
      setting still switches titles live. Tests cover both states.
- [ ] No font is requested at start, and preload still reaches the title. The unused loaders and manifest entries are gone,
      or kept only if something else uses them.
- [ ] The two font files, their OFL text and their three rows in `LICENSES.md` are removed together; the licence tests pass.
- [ ] The docs say what the game does now. Records of past decisions stay, with a short note that this ticket replaced them.
- [ ] Pictures of the title, a story line and a fact card at 1280x720 look the same before and after, on a machine
      without Tangerine installed; one more with "Plain font" on.

## Notes / DO NOT

- `src/story/types.ts` is a shared file: change only its comment on `plainFont`, and not while T-2053 or T-2057 is open.
- Do not change sizes, spacing or wording of titles. Do not edit `legacy/`, `CHANGELOG.md` or finished tickets.
- If another file names the font (`grep -rni tangerine src docs public tools index.html`), stop and report it, except
  `docs/RELEASE-CHECKLIST.md`, which the main session updates.
