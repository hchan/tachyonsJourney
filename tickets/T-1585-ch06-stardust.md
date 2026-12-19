---
id: T-1585
title: Ch06 says supernovas scatter the elements we are made of
kind: content
chapter: 6
status: ready
priority: high
size: S
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch06-circle-of-life.ts, src/story/chapters/ch06-stardust.test.ts]
---
## Goal
README: heavier elements are forged in stars and scattered by supernovae to seed rocky planets and life. The story data never says so. After `ch06.star.3` add a narrator line (recommended, owner may veto): "When giant stars explode, they scatter elements like oxygen, calcium and iron into space. New planets, and people, are made from that stardust." Add a fact `ch06.fact.stardust` titled "We are made of star stuff", tag `established`, listed wherever ch06's other facts are listed. Keep to existing per-step limits; if an existing test (mission copy length, structure, CHAPTERS.md) needs another file, STOP and report.
## Acceptance
- Fails first: ch06-stardust.test.ts checks the line exists after ch06.star.3 and the fact exists with tag established.
- The gate is green.
