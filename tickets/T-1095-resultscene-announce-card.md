---
id: T-1095
title: Fact screen: announce each new card to screen readers
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/ResultScene.ts, src/game/scenes/ResultScene.test.ts]
---
## Goal
render() swaps the fact card and refocuses the same Next button, so a screen reader hears nothing new (T-0345 only added aria-describedby, read once). Decision (quieter option): make the 'Fact n of m' line aria-live=polite so its text change is announced; keep focus on Next so Enter still advances. Fails-first test: after one click on Next the position line has aria-live polite and its text changed.
