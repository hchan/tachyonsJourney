---
id: T-1856
title: A QA suite checks the mini-games at the largest text in small windows
kind: test
status: ready
chapter: none
parent: none
priority: normal
size: M
model: sonnet
depends: [T-1854, T-1855, T-1841]
files: [tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts, tools/qa/run.ts, docs/UI-SCALE.md, docs/TESTING.md]
---
## Goal
`textmax` tests only 1280x720 and 1024x768, so faults in small or zoomed windows (such as T-1848) are found only by eye. It also saves screenshots only for failing states, so nobody can look over a passing run.

## Acceptance
- [ ] A separate `textmax-small` suite runs the mini-games at 640x360 and 900x506, including a state with the hint open.
- [ ] `--shots` saves a screenshot of every state. A failing panel state always saves one.
- [ ] A `KNOWN` entry can name a window size, so a fault known in a small window still fails in a large one. Unit test.
- [ ] It checks Hint closed, Hint open and after a win. Each game that still has words or controls under Hint, Menu or "Keep going" gets its own `T-new-*` ticket (this replaces T-1848).
- [ ] Faults that already have a ticket print as known with its id. A fault that is not listed fails the run. Unit test.
- [ ] Both docs name the suite and the flag. Gate green.

## Notes / DO NOT
- Already ticketed small-window faults: T-1849, T-1864, T-1870, T-1883, T-1886, T-1888, T-1889, T-1891. Confirm each is really seen before listing it as known.
- Keep it out of the normal `textmax` run, which already takes minutes.
- DO NOT edit anything under `src/`.
