---
id: T-1548
title: ch01 Big Bang line says "And then, mid-spin ... it happened."
kind: content
chapter: ch01-she-said-yes
status: ready
priority: low
size: S
model: sonnet
parent: none
depends: [T-1541]
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/ch01-ch02-outro.test.ts]
---
## Goal
Owner decision (2026-12-19). Since T-1541 the facts card sits between the spin and the Big Bang line, so "it" lost its anchor. In ch01-she-said-yes.ts (~l.72) "And then ... it happened." becomes "And then, mid-spin ... it happened." The rest of the line stays the same.
## Acceptance
- Fails first: a data test that the line starts with "And then, mid-spin ... it happened.". The gate is green.
