---
id: T-1849
title: The sound caption does not cover the flag in ch03.game at the largest text size
kind: bug
status: ready
chapter: ch03
parent: none
priority: low
size: S
model: sonnet
depends: [T-1841, T-1888]
files: [src/game/ui/SoundCaption.ts, src/game/ui/SoundCaption.test.ts]
---

## Goal

Seen in screenshots while building T-1836. With Text size largest, at 1280x720 and 1024x768, the
sound caption (top centre) sits over part of the flag ledge at the top of the climb in `ch03.game`.
"A soft click" covers the right end of the ledge. The measured box of the longest caption is wider
and also reaches the flag. The caption shows only for a short time.

## Acceptance

- [ ] At the largest text size, 1280x720 and 1024x768, the longest caption covers neither the flag
      nor the flag ledge, checked by screenshot.
- [ ] The same at 640x360 and 900x506, where "A soft click" also covers the right end of the flag ledge
      (seen again in the T-1888 screenshots).
- [ ] The caption stays clear of Menu, Hint, the mission line and the attempt panel.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT

- DO NOT move the ledges or change any wording.
