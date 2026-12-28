---
id: T-2052
title: Molly gets a burrow with a door, and the cosmic string becomes a glowing web
kind: task
status: ready
chapter: ch08
parent: T-1933
priority: high
size: M
model: sonnet
depends: [T-2046]
files: [src/three/assets/propLooks.ts, src/three/assets/propLooks.test.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapterArt.test.ts, docs/art/ASSET-LIST.md]
---

## Goal

`ch08.home` says Molly is "home, safe and snug", but there is no door or ground, the tree floats and a huge acorn stands
beside Tachyon. In `ch12.string` the words say thin glowing lines "joined like a web", but the picture is a striped loop.

- New prop `burrow`: a grassy mound with a round wooden door and a warm lit window. `ch08.home` shows it on the ground by
  Molly, using the beat override from T-2046, and leaves the big acorn out.
- `acorn-tree` gets a small mound at its roots so it does not float, and the acorn is smaller than Molly.
- `cosmic-string`: one bright flowing line with a few thin branches that meet it, no stripes.

## Acceptance

- [ ] Every prop still disposes fully (existing tests extended to `burrow`).
- [ ] `burrow` has a row wherever prop ids are listed or tested.
- [ ] No prop overlaps a face at 1280x720 or 640x360.
- [ ] The string glow does not flash or pulse quickly; reduced motion is calmer.
- [ ] Before and after pictures at 1280x720, 640x360 and 480x270, plus largest text and high contrast at 1280x720, opened and judged by the builder.

## Notes / DO NOT

- If `ChapterStage.ts` must change, stop and report.
- Do not change wording, rules, hit areas, focus order or text layout. Do not loosen an assertion.
