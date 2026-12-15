# Privacy

What the game does with data, for maintainers. The player-facing version is `public/privacy.html`
(shipped as `privacy.html`, linked from `index.html` with a relative URL so it works under
`/tachyonsJourney/`).

## Facts (as of this page)

- No accounts, no analytics, no trackers, no cookies, no third-party scripts or font URLs.
- No runtime network calls. The game loads its own files (pages, assets, fonts) from the site that
  serves it and sends nothing.
- Everything is stored only in the browser's `localStorage`, under three keys, all on the device:
  - `tachyons-journey.save` (`SAVE_KEY` in `src/core/save.ts`): progress and settings.
  - `tachyons-journey.save.unreadable` (`UNREADABLE_KEY`, `src/core/save.ts`): a backup copy of a
    save that could not be read, so a later write cannot lose it.
  - `tachyon.feedback.v1` (`FEEDBACK_KEY`, `src/core/feedback.ts`, wired in `src/game/shell.ts`):
    the player's own optional ratings (1-3) and "confusing step" notes, last 200 entries, kept
    on the device and never sent anywhere. The feedback panel also shows a short export code; an
    adult copies it by hand if they want to share it. The game never sends it.
  Clearing site data removes all three.
- `index.html` has a description meta tag, `lang="en"`, a `<noscript>` message and a small
  "Privacy" link (keyboard reachable, fixed in a corner, not covering the game).
- No contact line (decision D6, 2026-12-01). `tools/ci/release-todo.ts` fails a deploy if any
  `TODO(owner)` text is left in `dist/`; `pages.yml` runs it after release-assets.

## How to keep it true

Update `public/privacy.html` and this file in the same change when you:

- add a `localStorage`, `sessionStorage`, IndexedDB or cookie key, or store anything new in the save;
- add any `fetch`, XHR, WebSocket, beacon, remote font, script, image or other request to another origin;
- add an account, a score board, error reporting or any analytics (also against CLAUDE.md);
- change the hosting in a way that adds third parties.

Check with `git grep -nE "localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon|WebSocket" src`.
