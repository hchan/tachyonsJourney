---
id: T-1566
title: Kinder chapter quotes for ch02 and ch12
kind: content
chapter: all
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: [T-1560]
files: [src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch12-you-found-me.ts, src/story/chapters/quotes.test.ts, docs/story/CHAPTERS.md]
---
## Goal
The tone review of the chapter quotes flagged two of them. Recommended rewrites (owner may veto):
- ch02: "Failure is forgivable, but a lack of heart is a loss of hope." becomes "Mistakes can be forgiven. Keep your heart, and you keep hope." The old line is too abstract for age 9 and ends on "loss".
- ch12: "Whoever you are, someone is looking for you." becomes "No one stays lost for good. Someone is always searching." Spoken straight to a child, the old line can read as a stranger looking for them.
Update the "Chapter quotes" table in docs/story/CHAPTERS.md by hand. Lower `MAX_QUOTE_WORDS` in quotes.test.ts from 15 to 12, now that every quote fits.
## Acceptance
- Fails first: with the limit at 12, quotes.test.ts fails on the old ch02 quote (13 words).
- No copy of the two old quotes remains in src/ or docs/.
- The gate is green.
