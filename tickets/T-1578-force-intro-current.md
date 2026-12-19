---
id: T-1578
title: Force intro says the field pushes a wire only when current flows
kind: content
chapter: 9
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: [T-1575]
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch09-force-text.test.ts, docs/story/CHAPTERS.md]
---
## Goal
The science check of T-1575 found two problems in the ch09 force `intro`: a magnetic field is not only a push (magnets pull too), and the field pushes a wire only while a current flows in it. Recommended wording (owner may veto; "invisible" stays out, per T-1567), tag established:
"A current is electricity flowing along a wire. A magnet has a field, a pull or push all around it. When current flows in a wire near a magnet, the field pushes the wire!"
Leave the hint unchanged. Update CHAPTERS.md only if it quotes the intro word for word.
## Acceptance
- Fails first: ch09-force-text.test.ts checks the intro contains "a pull or push" and "When current flows in a wire"; the "the magnet's field" check from T-1573 is replaced by these; the 35-word, no-"invisible" and no-"Make a corner" checks stay.
- The gate is green.
