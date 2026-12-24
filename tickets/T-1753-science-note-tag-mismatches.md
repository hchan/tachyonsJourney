---
id: T-1753
title: Resolve fact tag vs science-note tier mismatches
kind: content
status: draft
chapter: none
parent: none
priority: normal
size: S
model: opus
depends: [T-1752]
files: [docs/SCIENCE-NOTES.md]
---
## Goal
T-1752 left these facts unlinked because the fact tag differs from the SN row tier. Decide per pair which side is right (run `science-fact-checker`), then link them in `src/story/scienceNoteLinks.ts`.

- ch05.fact.zone (established) vs SN-025 (best-idea)
- ch09.fact.blunder (established) vs SN-007 (best-idea)
- ch09.fact.dark (best-idea) vs SN-008 (established)
- ch11.fact.dark-matter, ch11.fact.dark-energy (established) vs SN-009 (best-idea)
- ch11.fact.dark-energy-idea (best-idea) vs SN-007 (best-idea, loose match, check wording)
- ch12.fact.phase (best-idea) vs SN-035 (what-if)

Facts with no row yet: ch01.planck-unknown, ch01.inside, ch03.sunlight, ch05.water, ch06.stardust, ch07.sun, ch07.earth, ch08.mammals, ch08.help, ch09 lensing/web/ratio-real, ch10.infrared, ch12.phase-again.
