---
id: T-2046
title: Story scenes show only who and what is really there
kind: task
status: ready
chapter: all
parent: T-1933
priority: high
size: M
model: sonnet
depends: []
files: [src/story/types.ts, src/story/chapterArt.test.ts, src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts, src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts, src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch05-goldilocks-zone.ts, src/story/chapters/ch06-circle-of-life.ts, src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch12-you-found-me.ts, docs/THREE-BRIDGE.md]
---

## Goal

A chapter has one fixed `art` (backdrop, props, cast), so every story scene in it looks the same. In `ch02.alone` the words
say "They were all gone" while Harry and Helen stand there smiling.

Add an optional `art` to `StoryBeat`: `backdrop`, `props` and `cast`, each optional and replacing the chapter's value, plus
optional `joined: [id, id]` for two cast members pressed together as one. `StoryScene` merges it over `chapter.art`
for `data.step.beatId`. A beat without it looks exactly as today. Do NOT change any chapter's own `art`: `friends.ts`,
the mini-games and the win moment read it.

| Beat | Cast | Props |
|---|---|---|
| ch01.wake, ch01.spin | as now | as now |
| ch01.bang, ch01.apart | tachyon | none |
| ch02.alone | tachyon | none |
| ch02.wedding | as now | none |
| ch02.shine | as now, `joined: [harry, helen]` | none, backdrop `star-core` |
| ch05.intro | as now | none (the planet is not found yet) |
| ch06.donum | as now | none |
| ch06.star | tachyon | as now |
| ch06.escape | tachyon | black-hole only |
| ch11.intro | tachyon | none |
| ch11.quest | tachyon | as now |
| ch11.beyond | tachyon | distant-star only |
| ch12.intro | tachyon | none, backdrop `cosmic-web` |
| ch12.string | tachyon | as now, backdrop `cosmic-web` |
| ch12.reunion | as now | none (the wormhole is the backdrop) |

`joined`: the two overlap slightly, side by side, faces both readable, with a soft warm glow behind them. The speaker
`harry-and-helen` lights both; every other shared or off-stage speaker behaves as now. Also light `tera` when the speaker is
`girl-tachyon` and she is on stage: she is the same character.

## Acceptance

- [ ] A pure merge function is tested: no beat art, each field alone, all fields; an empty list means none and is not ignored.
- [ ] A test over every registered beat: known backdrop, prop and cast ids; `joined` ids are in that beat's cast.
- [ ] A test that every on-stage cast speaker of a beat is in its cast, and that nobody named above as gone is there.
- [ ] `harry-and-helen` lights both joined orbs; `girl-tachyon` lights `tera`; the narrator lights nobody.
- [ ] Stage dispose still brings memory back to its earlier value, joined glow included; two restarts leak nothing.
- [ ] docs/THREE-BRIDGE.md says in a few lines how a beat overrides the art.
- [ ] Before and after pictures at 1280x720, 640x360 and 480x270, plus largest text and high contrast at 1280x720, opened and judged by the builder.

## Notes / DO NOT

- `src/story/types.ts` is a shared file: only this ticket edits it.
- T-2044 owns `src/three/cast/*`: do not edit those files. T-2052 does chapter 8, T-2053 the faces.
- One glow object at most, soft, never pulsing faster than the orbs breathe. Do not change wording, rules, hit areas, focus order or text layout. Do not loosen an assertion.
