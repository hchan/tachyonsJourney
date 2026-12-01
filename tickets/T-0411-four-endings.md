---
id: T-0411
title: Write the four draft endings
kind: content
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/story/endings.ts, src/story/endings.test.ts]
---

## Goal

Only one ending is written; Big Freeze, Big Crunch, Big Rip and No End are `status: 'draft'`. Write each: 3-5 warm, kind epilogue lines for ages 9-13 in the existing characters' voices, no frightening imagery, tagged `what-if`, with an honest note on what scientists think today (the current leading idea is a slow cooling, the others are less favoured or open). Set them to `written`. Update tests that pin draft text. Read .claude/rules/content-science.md first. Story data only. Do NOT run Prettier outside these files.

## Acceptance

- All five endings `written`, 3-5 lines each, every line 25 words or fewer.
- Report every new line. The main session runs science-fact-checker and dialogue-tone-editor afterwards.
- `corepack pnpm gate` exits 0.
