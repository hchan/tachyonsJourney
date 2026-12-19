---
id: T-1581
title: String game beads show a memory of each chapter's friend
kind: content
chapter: 12
status: ready
priority: high
size: S
model: sonnet
parent: none
depends: []
files: [src/story/stringMemories.ts, src/story/stringMemories.test.ts, src/game/minigames/string/beads.test.ts]
---
## Goal
README ch12: following the string "goes through the summary of all his friends". `STRING_MEMORIES` in src/story/stringMemories.ts is still empty ("Empty until T-0701", a ticket never filed), so the beads show only chapter titles. Fill one entry per chapter ch01 to ch11: `friend` is the friend met in that chapter (Girl Tachyon, Harry and Helen, Garry, Ingrid, Molly, Albert Einstein, etc., taken from that chapter's data; use "the stars" or similar only if a chapter has no friend), and `line` is one warm memory of 12 words or fewer, true to what happens in that chapter's data and to the ch12 remember lines (ch12-you-found-me.ts ~l.73-90). Recommended by the main session (owner may veto); no new science claims beyond what the chapter already says. Comment line: drop "Empty until T-0701".
## Acceptance
- Fails first: new stringMemories.test.ts checks every chapter id ch01..ch11 in the registry has an entry, each `line` is 12 words or fewer, and no `friend`/`line` is empty.
- The gate is green.
