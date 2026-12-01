---
id: T-0097
title: Privacy note page, noscript message and page meta for the public build
kind: task
status: review
chapter: none
parent: T-0090
size: S
model: sonnet
depends: []
files: [public/privacy.html, index.html, docs/PRIVACY.md]
---
## Goal
A public game for 9 to 13 year olds needs a plain statement of what it does with data.
- `public/privacy.html`: static, no scripts, readable at age 9 to 13 and for parents. Says:
  no accounts, no analytics, no trackers, no network calls after load; progress is saved
  only in this browser's local storage and can be cleared by clearing site data. Contact
  line per owner decision D6 (leave a `TODO(owner)` placeholder if unanswered; T-0099
  refuses a release with that placeholder).
- `index.html`: `<meta name="description">`, `lang` stays `en`, a `<noscript>` message,
  and a small DOM link to `privacy.html` that stays keyboard-reachable and does not cover
  the game (relative URL so it works under `/tachyonsJourney/`).
- `docs/PRIVACY.md`: the same facts for maintainers, plus "how to keep it true" (any new
  storage key or network call must update the page).

## Acceptance
- [ ] After `corepack pnpm build`, `dist/privacy.html` exists and `dist/index.html` links
  to it with a relative URL (a check command in the commit body shows it).
- [ ] `corepack pnpm gate` exits 0 (`index.html` is a risky path).

## Notes / DO NOT
- No favicon here: the icon is `owner-made-unconfirmed` (follow-up after T-0095).
- No cookie banner: there are no cookies. Do not add any third-party script or font URL.
