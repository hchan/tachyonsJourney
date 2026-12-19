---
id: T-1618
title: Concept intro lines for ten mini-games (draft for owner)
kind: content
status: draft
chapter: all
parent: none
priority: normal
size: L
model: sonnet
depends: [T-1617]
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch05-goldilocks-zone.ts, src/story/chapters/ch06-circle-of-life.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch12-you-found-me.ts]
---
## Goal
Every mini-game scene now shows `spec.intro` as a one-line concept intro before its how-to-play text (T-1603, T-1614 to T-1617). Only ch01.spin, ch08.fossils and ch09.force have one. This ticket proposes a short intro for the games whose how-to-play text does not already explain the idea behind the game. Games skipped because the how-to-play already does this: ch02.game (fusion), ch04.barcode (elements), ch07.game (momentum), ch10.game and ch10.redshift (redshift).

**All wording below is a draft for the owner.** The owner should approve or edit it, then set the ticket to `ready`, splitting it into two tickets of at most 5 chapter files each before building (size L).

| game | draft intro | tag |
|---|---|---|
| ch01.game | Just after the Big Bang, space was packed with stuff so hot it glowed. As space grew, it cooled. | established |
| ch02.kitchen | Stars cook up atoms! In a star's hot middle, the centres of small atoms join into bigger ones. That's fusion. | established |
| ch03.game | Garry can't fly straight out of a star's middle. It is so crowded that light keeps bumping into things, so the trip takes a very long time. | established |
| ch04.game | Light travels in waves, like ripples on a pond. Each colour has its own wave size, called its wavelength. | established |
| ch05.game | Every star has a just-right zone. Hotter, brighter stars have theirs farther out. Cooler stars keep theirs close. | established |
| ch06.game | An orbit is a path around something heavy, like a black hole. On an oval orbit, you move slowest at the far end. | established |
| ch08.game | Many small mammals, like mice and squirrels, carry nuts and seeds away to eat later. Some forgotten ones grow into new trees. | established |
| ch09.game | Most of the universe seems to be dark matter and dark energy. We can't see either one. Dark matter pulls, and dark energy pushes. | best-idea |
| ch11.game | Asteroids are rocky leftovers from when planets formed. They circle their star, just like planets do. | established |
| ch12.game | A cosmic string would be a thread of energy, thinner than an atom but longer than a galaxy. It is still just an idea. | what-if |

Review round 1 (2026-12-19): science-fact-checker and dialogue-tone-editor both ran. They found that ch03 copied its chapter's fact card, ch06 said "star" in a black-hole game, ch02 said "atoms" where the chapter says "atom centres", and ch12 nearly repeated its tip. All are rewritten above. ch08 was fine apart from the mice and squirrels detail. Round 2: science-fact-checker confirmed ch05 and ch06. For ch12 it suggested "thinner than an atom" and dropped the copy of the fact card's "Nobody has found one yet".

## Acceptance
- Each listed spec gets `intro:` with the approved text. No other text changes.
- The existing intro contract and concept-first tests pass. If a test pins text, stop and report.
- science-fact-checker and dialogue-tone-editor run on the drafts before the owner sees them, and again before landing.
