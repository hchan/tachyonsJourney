---
id: T-1300
title: wavelengthToHex returns black below 380 nm
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/colourpick.ts, src/core/colourpick.test.ts]
---
## Goal
Latent bug: the branch nm < 490 has no lower bound, so wavelengthToHex(300) returns 0x0000ff. Owner decision (you decide): anything below 380 nm returns 0x000000, same as above 780. Test first at 379.9, 380, 780, 780.1 and each branch edge. In-game colours (440 to 620 nm) and the colour-blind and nanAudit tests must not change.
