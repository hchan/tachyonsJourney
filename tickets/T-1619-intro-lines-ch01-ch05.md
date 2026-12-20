---
id: T-1619
title: Add concept intro lines to ch01.game, ch02.kitchen, ch03.game, ch04.game, ch05.game
kind: content
status: ready
chapter: all
parent: T-1618
priority: normal
size: M
model: sonnet
depends: [T-1617]
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch05-goldilocks-zone.ts]
---
## Goal
Set `intro:` on each mini-game spec below to the exact text in the table, which comes from T-1618 after two rounds of science-fact-checker and dialogue-tone-editor review. The owner's standing rule (2026-12-19) is to take the recommended text, and the owner may veto it. Put `intro:` right after `howToPlay:`, as ch08.fossils and ch01.spin do. Change no other text. The science tag is a record only: if the spec has no tag field, do not add one.

| game | intro | tag |
|---|---|---|
| ch01.game | Just after the Big Bang, space was packed with stuff so hot it glowed. As space grew, it cooled. | established |
| ch02.kitchen | Stars cook up atoms! A star's middle is so hot and squashed that tiny atom centres crash and stick together. That's fusion. | established |
| ch03.game | Garry can't fly straight out of a star's middle. It is so crowded that light keeps bumping into things, so the trip takes a very long time. | established |
| ch04.game | Light travels in waves, like ripples on a pond. Each colour has its own wave size, called its wavelength. | established |
| ch05.game | Every star has a just-right zone. Hotter, brighter stars have theirs farther out. Cooler stars keep theirs close. | established |

## Acceptance
- Fails first: before the edit, a quick check shows each listed spec has no `intro`. After the edit, `intro` is exactly the text above.
- The intro contract, concept-first, chapter and text tests pass unchanged. If a test pins text or a budget (size-check), STOP and report.
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
