---
id: T-1287
title: Source-scan motion contract for src/game/ui
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/motion.contract.test.ts]
---
## Goal
Any non-test ui/*.ts that sets transition, animation, transform or smooth scrolling must also read reduced motion. Panels with a no-motion header (CosmicCalendar, Discoveries, Explore, SoundCaption) must set none. Narrow regexes, empty allowlist with a reason per entry, and a self-check on made-up source like hitTarget.contract.test.ts.
