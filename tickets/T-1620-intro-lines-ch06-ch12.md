---
id: T-1620
title: Add concept intro lines to ch06.game, ch08.game, ch09.game, ch11.game, ch12.game
kind: content
status: ready
chapter: all
parent: T-1618
priority: normal
size: M
model: sonnet
depends: [T-1617]
files: [src/story/chapters/ch06-circle-of-life.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch12-you-found-me.ts]
---
## Goal
Set `intro:` on each mini-game spec below to the exact text in the table, which comes from T-1618 after two rounds of science-fact-checker and dialogue-tone-editor review. The owner's standing rule (2026-12-19) is to take the recommended text, and the owner may veto it. Put `intro:` right after `howToPlay:`, as ch08.fossils and ch01.spin do. Change no other text. The science tag is a record only: if the spec has no tag field, do not add one.

| game | intro | tag |
|---|---|---|
| ch06.game | An orbit is a path around something heavy, like a black hole. On an oval orbit, you move slowest at the far end. | established |
| ch08.game | Many small mammals, like mice and squirrels, carry nuts and seeds away to eat later. Some forgotten ones grow into new trees. | established |
| ch09.game | Most of the universe seems to be dark matter and dark energy. We can't see either one. Dark matter pulls, and dark energy pushes. | best-idea |
| ch11.game | Asteroids are rocky leftovers from when planets formed. They circle their star, just like planets do. | established |
| ch12.game | A cosmic string would be a thread of energy, thinner than an atom but longer than a galaxy. It is still just an idea. | what-if |

## Acceptance
- Fails first: before the edit, a quick check shows each listed spec has no `intro`. After the edit, `intro` is exactly the text above.
- The intro contract, concept-first, chapter and text tests pass unchanged. If a test pins text or a budget (size-check), STOP and report.
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
