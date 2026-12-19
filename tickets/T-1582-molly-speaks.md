---
id: T-1582
title: Molly speaks in ch08
kind: content
chapter: 8
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/game/ui/speakers.ts, src/game/ui/speakers.test.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch08-molly.test.ts, docs/story/CAST.md]
---
## Goal
Molly is the hero of the ch08 mission, but only the narrator and Tachyon talk about her. Add `molly: 'Molly'` to the speaker names, and give Molly 2 or 3 short lines (12 words or fewer each, warm, age 9-13) in ch08: one when Tachyon meets her before the mini-game and one thank-you when she is home (~l.62). New line ids only; keep existing ids. Recommended by the main session (owner may veto). No new science facts. Einstein stays narrated: he is a real person, so no invented quotes.
Add Molly to docs/story/CAST.md as a speaker (no cast orb yet; that matches CHAPTERS.md).
## Acceptance
- Fails first: ch08-molly.test.ts checks ch08 has at least 2 lines with speaker `molly`, each 12 words or fewer; speakers.test.ts checks `speakerName('molly')` is 'Molly'.
- The gate is green.
