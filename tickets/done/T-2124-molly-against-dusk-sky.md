---
id: T-2124
title: Molly's head stands clear of the dusk sky in small windows
kind: art
status: dropped
chapter: ch08-dinosaurs-to-mammals
parent: T-1933
priority: low
size: S
files: [src/three/stages/backdrops.ts, src/three/stages/backdropPixels.ts, src/three/stages/backdrops.test.ts]
---

## Goal

The `woodland` hills (T-2120) are dark enough to stand 3 to 1 behind Molly's body colour. In small lifted windows her
head, and at 480x270 with the largest text her upper body, are in front of the warm sunset sky instead, where the
measured ratio falls to about 1.2 to 2.4 to 1. `docs/art/STYLE-BIBLE.md` asks for 3 to 1.

## Acceptance

- [ ] At 480x270, with normal and largest text, the sky or hill right behind Molly is at least 3 to 1 from her body
      colour, or her outline is set off another way (for example a soft rim).
- [ ] The scene keeps its warm evening sky at 1280x720.
- [ ] A test that fails without the change, and before and after pictures.

## Notes / DO NOT

- Also seen at 1280x720: her shaded side is about 2.6 to 1 against the hills (the lit body is 3.1 or more).

## Dropped

2026-12-31: Only in the smallest windows. At 1280x720 her lit body is 3.1 to 1 or more against the hills. Accepted, to keep the warm evening sky.
