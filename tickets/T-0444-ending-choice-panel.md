---
id: T-0444
title: Ending choice panel and endings-found list
kind: feature
status: ready
chapter: ch12
parent: T-0441
size: M
model: sonnet
priority: high
depends: [T-0442]
files: [src/game/ui/EndingChoicePanel.ts, src/game/ui/EndingChoicePanel.test.ts, src/game/ui/EndingsFoundList.ts, src/game/ui/EndingsFoundList.test.ts]
---

## Goal

DOM panels, copying the pattern of `src/game/ui/TagQuizPanel.ts`.

- `EndingChoicePanel`: a labelled region with one `button` per option (`HIT_CSS`); focus starts on the first option; the teach card's tag label reuses `FactCardView`.
- `EndingsFoundList`: found endings listed; not-yet-found ones show "Not found yet".
- No motion when reduced motion is on. Clean up on destroy.
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first (jsdom: keyboard Enter, focus, aria, teardown)
- [ ] `corepack pnpm gate` exits 0
- [ ] dialogue-tone-editor and code-reviewer pass
