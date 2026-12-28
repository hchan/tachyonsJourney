---
id: T-2086
title: Keep faces above the story box in small windows and at the largest text
kind: bug
status: ready
chapter: all
parent: T-1933
priority: normal
size: M
model: sonnet
depends: [T-2046]
files: [src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts, src/game/scenes/storyStage.ts, src/game/scenes/storyStage.test.ts, src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts, src/game/keyboardChapter.test.ts, src/game/screenReaderChapter.test.ts, src/game/scenes/TitleStory.restart.test.ts]
---

## Goal

In story scenes the dialogue box covers part of the characters. At 480x270 it hides their mouths and accessories, at
640x360 their lower faces and Harry's bow tie, and at 1280x720 with the largest text the bow tie. T-1937 only promised
1280x720 with normal text. These sizes are what browser zoom gives a player. T-2046 did not change it: pictures from
before and after that ticket show the same overlap. At 480x270 the box also hides the door of Molly's burrow and the small
acorn in `ch08.intro` (T-2052).

## Acceptance

- [ ] At 640x360, 480x270 and 1280x720 with the largest text, every face and accessory in every story beat is clear of
      a two-line dialogue box, shown by a test that fails without the change and by pictures.
- [ ] 1280x720 with normal text looks as it did, and no character or prop is cut off or overlapping.

## Notes / DO NOT

- Do not change wording, rules, hit areas, focus order or text layout.
- The stage may need to know how much of the picture the box covers; the story scene files are listed for that only.
- The stage must follow a resize or a text-size change, and stay still while a line is being read.
- This replaces T-2056, which was reverted. Its work is `ce76f4e1`: bring over only its six source and test files with
  `git checkout ce76f4e1 -- <files>`. Then add `watchClearBand: () => () => undefined` to the `storyStage` fakes in
  `keyboardChapter.test.ts`, `screenReaderChapter.test.ts` and `TitleStory.restart.test.ts`. The missing export in those
  fakes is what turned the landing red. Run all of `src/game` before committing.
