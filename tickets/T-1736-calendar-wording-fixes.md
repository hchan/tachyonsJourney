---
id: T-1736
title: Calendar wording fixes after review (carbon, long sentence)
kind: content
status: ready
chapter: all
parent: none
priority: normal
size: XS
model: sonnet
depends: [T-1731]
files: [src/story/cosmicCalendar.ts, src/story/cosmicCalendar.test.ts]
---
## Goal
Review of T-1731 (main session science check plus dialogue-tone-editor) found two fixes in `src/story/cosmicCalendar.ts`. Wording drafted by the main session; use it exactly:

1. `exploding-stars` body. Most carbon comes from smaller, older stars, not exploding ones, so drop it: "Big stars do not last long. When they explode, they throw oxygen, iron and other new atoms out into space. Some of those atoms are now inside you!"
2. `runaway-galaxies` body. Split the 23-word first sentence: "In the 1920s, scientists showed that far galaxies are moving away from us. The further away they are, the faster they go. On our calendar, that is the last second of the year."

## Acceptance
- [ ] Fails first: `cosmicCalendar.test.ts` asserts no event body names carbon as made by exploding stars (`exploding-stars` body has no "carbon"), and that no sentence in any body is over 20 words.
- [ ] If the 20-word sentence rule fails on an older event, STOP and report which; do not reword other events.
- [ ] Gate: pc-secrets, test, typecheck, lint, depcruise, build.
