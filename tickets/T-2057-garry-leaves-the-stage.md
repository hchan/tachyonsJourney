---
id: T-2057
title: Garry leaves the stage when the words say he has gone
kind: task
status: ready
chapter: ch06
parent: T-1933
priority: normal
size: M
model: sonnet
depends: [T-2046, T-2053]
files: [src/story/types.ts, src/story/chapterArt.test.ts, src/story/chapters/ch06-circle-of-life.ts, src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts, src/game/scenes/storyStage.ts, src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts, docs/THREE-BRIDGE.md]
---

## Goal

In `ch06.donum` Garry stays on stage, smiling, while lines 3 to 5 say that Tachyon was sad to see him go. Found by the art
review of T-2046.

- A beat's `art` may say that a cast member leaves at a line, for example `leaves: { garry: 'ch06.donum.3' }`. When that
  line starts, the friend fades out gently and the ones who stay move to where they would stand without them.
- Use it for Garry in `ch06.donum`, from line 3.
- When the speaker is `harry-and-helen` and the two are not `joined` (`ch02.wedding`), light both of them.

## Acceptance

- [ ] From `ch06.donum.3` on, only Tachyon is on stage; in lines 1 and 2 both are there. A test fails without the change.
- [ ] Reduced motion: no movement, a short fade only. Restarting the scene shows Garry again.
- [ ] A test over the story data: everyone who leaves is in that beat's cast, and the line belongs to that beat.
- [ ] Everything is disposed on shutdown, also in the middle of a fade.
- [ ] Before and after pictures of lines 2 and 3 at 1280x720 and 640x360, opened and judged by the builder.

## Notes / DO NOT

- Do not split the beat or change the chapter's steps, because saves point at them. Do not change any wording.
- `src/core/friends.ts` and the mini-games read the chapter's own art: leave it as it is.
