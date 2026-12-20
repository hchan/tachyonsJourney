---
id: T-1692
title: Headless QA suite "trailer": play, skip and reduced-motion runs from the Title button
kind: task
status: ready
chapter: none
parent: T-0058
priority: normal
size: S
model: sonnet
depends: [T-1691]
files: [tools/qa/suites/trailer.ts, tools/qa/suites/trailer.test.ts, tools/qa/run.ts, docs/PLAYTEST.md, docs/TESTING.md]
---
## Goal
The trailer (T-1686, T-1691) has unit tests only; nobody has run it in a browser. Add a `trailer` suite to the QA runner so `corepack pnpm qa trailer --local` checks it in our own headless Chrome. All runs are headless (owner rule).

Model the suite on `tools/qa/suites/smoke.ts` and `textmax.ts` (same `(cdp, url, out) => Promise<string[]>` shape, same problem collection: page errors, `console.error`, off-origin requests, HTTP 400+). It needs no `VITE_E2E` build; use DOM only.

Runs, each from a fresh page load:
1. **Skip:** wait for the Title, click the button whose text is `TRAILER_BUTTON_TEXT` ("Watch the trailer", `src/game/scenes/TitleScene.ts`; read the text from there, do not import game code into tools if the boundary forbids it, then copy the string with a comment). Wait until the trailer's Skip button exists, save one screenshot to `<out>/trailer/`, click Skip, wait (bounded, about 10 s) for the Title, and check `document.activeElement` is the "Watch the trailer" button.
2. **Play to the end:** same start, take a screenshot about every 5 s, and wait (bounded by the trailer length plus 10 s, read from the shot data in `src/story` or a stated constant) for the Title to return with focus on the button.
3. **Reduced motion:** run 1 again with `Emulation.setEmulatedMedia` `prefers-reduced-motion: reduce`.

A missed wait is a problem string, never a thrown error or a hang. Pure helpers (for example the problem formatting, the end-wait bound, the focus check result) go in exported functions tested in `trailer.test.ts` with `node --test`.

Register the suite in `SUITES` in `tools/qa/run.ts` and in its usage text. Add a `trailer` row to the suite table in docs/PLAYTEST.md and to the tools/qa file table there, and name `trailer.test.ts` in docs/TESTING.md (the suite-tests row and the sentence listing which suites do not need `VITE_E2E`).

## Acceptance
- [ ] `trailer.test.ts` fails first (before `trailer.ts` exists) and passes after.
- [ ] `corepack pnpm qa trailer --local` passes headless on the laptop, and the report names the screenshots it wrote.
- [ ] `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- Headless only; launch Chrome only the way `tools/qa/run.ts` already does; kill only our own PIDs.
- No game code changes. If the trailer fails in the browser, report it as a follow-up; do not fix it here.
- Do not use `--remote` or the GPU PC.
