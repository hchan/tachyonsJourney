---
id: T-1673
title: Split the no-end ending note into short sentences
kind: content
status: ready
chapter: ch12
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/story/endings.ts, src/story/endings.test.ts]
---
## Goal
The science check of SN-069 found that the `no-end` note in src/story/endings.ts (about line 85) is one 30-word sentence. The Big Rip note uses short sentences. Replace it with exactly:
`'A what-if. The universe may well go on forever. But scientists think new stars will stop being born one day, very far in the future. By then, the gas to make them will have run out.'`
Wording drafted by the main session under the owner's autonomy rule (2026-12-19). The science stays the same (what-if tag, SN-069). Change no other line. If a test outside `files:` pins the old note text, STOP and report it.

## Acceptance
- Fails first: add an endings.test.ts case asserting that every ending note sentence is 20 words or fewer. It fails on the old no-end note.
- Whole-folder vitest on src/story and src/core, typecheck and lint pass. science-fact-checker and dialogue-tone-editor afterwards.

## Landing note (2026-12-19)

The dialogue-tone-editor asked for the note to end on distance in time, not on "run out". The landed text is: 'A what-if. The universe may well go on forever. Scientists think new stars will stop being born one day, when the gas to make them runs out. But that is very, very far in the future.' No facts changed; science-fact-checker said OK.
