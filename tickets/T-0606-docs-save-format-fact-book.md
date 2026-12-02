---
id: T-0606
title: Document the save format and the Fact book plus tag quiz
kind: docs
status: ready
chapter: none
priority: normal
size: M
model: sonnet
depends: []
files: [docs/SAVE-FORMAT.md, docs/FACT-BOOK.md, docs/README.md, docs/ARCHITECTURE.md]
---
## Goal
- `docs/SAVE-FORMAT.md`: the save as it exists in `src/core/save.ts` and `safeStorage.ts`. Cover the key, `SAVE_VERSION` 2, the fields, how v0 and v1 saves migrate, sanitising, and that a full storage never blocks play.
- `docs/FACT-BOOK.md`: cover `factBook.ts`, `FactBookPanel.ts`, `tagQuiz.ts` and `TagQuizPanel.ts`. No doc mentions `TagQuizPanel` yet.
- Drop "(planned)" from both `docs/README.md` and `ARCHITECTURE.md` line 74, and add an index row for FACT-BOOK.
## Acceptance
- [ ] Every claim is checked against the code. `tools/ci/docs-links.test.ts` passes.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files
