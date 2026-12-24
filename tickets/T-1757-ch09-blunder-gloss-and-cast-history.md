---
id: T-1757
title: ch09 blunder gloss, Planck wording, CAST.md Einstein history
kind: content
status: ready
chapter: ch09-smartest-man
parent: none
priority: normal
size: XS
model: sonnet
depends: [T-1755]
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch05-ch09.test.ts, docs/story/CAST.md]
---
## Goal
Follow-ups from the dialogue-tone-editor and science-fact-checker reviews of T-1755. Use this exact wording (decided by the main session):

1. `ch09.fact.blunder` body: "In the 1920s and 1930s, telescopes showed that the universe is expanding. Einstein is said to have called his constant his biggest blunder. A blunder is a big, silly mistake." (a fact card can be read alone, so it glosses "blunder").
2. `ch09.fact.dark` body: "The European Space Agency's Planck satellite helped work out what the universe is made of. It's about 5% ordinary matter (atoms), 27% dark matter and 68% dark energy. Nobody knows yet what the dark parts are. Maybe you'll find out!" (the shares are inferred from the cosmic microwave background with the standard model, not measured directly; shorter sentences). Tag stays `established`.
3. `docs/story/CAST.md` line 15 (Einstein row) had the history backwards. Replace its description with: "Scientist who thought the universe stayed the same size and added a push to keep it still; he is said to have called it his biggest blunder, but something like it may be real (dark energy)."

## Acceptance
- Fails first: update `ch05-ch09.test.ts` to pin "helped work out what the universe is made of" (replacing the "measured that the universe" check) and "A blunder is a big, silly mistake", see it fail, then edit.
- Keep the existing "biggest blunder, never greatest blunder" test passing.
- Gate green, including build.
