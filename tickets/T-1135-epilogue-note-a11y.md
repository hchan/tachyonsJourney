---
id: T-1135
title: Epilogue list items keep the card note readable
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/EpilogueCards.ts, src/game/ui/EpilogueCards.test.ts, src/game/ui/panels.a11y.contract.test.ts]
---
## Goal
From review of T-1096. The aria-label on each li says only title, tag and state, so a screen reader may skip card.note. Keep the note reachable (aria-describedby on the note element, or drop the li label and rely on visible text). Tests build expected strings from EPILOGUE_CARDS_TEXT instead of hard-coded 'not found yet' / ', found'. Acceptance: a test fails if the note is unreachable.
