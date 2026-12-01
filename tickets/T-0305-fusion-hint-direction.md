---
id: T-0305
title: Fusion miss hint for Helen points the right way; win line is true
kind: bug
status: ready
chapter: ch02
parent: T-0277
size: S
model: sonnet
depends: []
files: [src/core/fusion.ts, src/core/fusion.test.ts, src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts, src/story/chapters/ch02-lost-and-alone.ts, docs/story/VOICE.md]
---
## Goal
Science and tone review of T-0277. `hintFor` (src/core/fusion.ts:80) tells the child to wait longer before tapping Helen when Helen arrived last (lastGapMs < 0). That is backwards, so a child who follows it keeps missing. The win line says "Many joins like this build helium", but the first join makes heavy hydrogen. "squeeze into one new atom" is also wrong, because it is the centres (nuclei) that join.

## Acceptance
- [ ] Helen-late hint: "Helen got there last. Tap her a little sooner!" A test pins both directions to the sign of lastGapMs and fails without the fix.
- [ ] Win line: "Fusion! Harry and Helen joined into heavy hydrogen and let out a burst of energy. A few more joins after this one make helium."
- [ ] ch02 howToPlay: "To fuse is to squeeze two atom centres together into one. Harry is slower. Tap him first, then Helen a moment later, so they meet in the middle." The standalone howToPlay in FusionGame.ts uses the same text.
- [ ] docs/story/VOICE.md line 18 quotes the current ch02 hint: "Harry is slower. Tap him first, then Helen a moment later."
- [ ] gate green.
