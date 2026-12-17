---
id: T-1465
title: Matrix QA reloads once when the Title never appears
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/qa/suites/matrix.ts, tools/qa/suites/matrix.test.ts]
---
## Goal
A remote matrix run failed once on its first size (1280x720@1) with "Title never appeared" and a pageerror "Failed to fetch dynamically imported module .../debugProbe-*.js". The next run passed every size, so the cause was a cold-start fetch hiccup, not the game. A failed chunk import never recovers by polling, so the suite waits 60 s and then reports a false failure.

In `matrix.ts` (around l.110) when the Title poll times out, navigate to the url once more and poll again before calling `bug(...)`. Keep the pageerror in the report if the second try also fails, so a real break still shows. Put the retry decision in a small pure helper so a unit test in `matrix.test.ts` can cover it without a browser (first try fails then second succeeds is ok; both fail reports the bug). Tests must not start Chrome or contact a GPU host.
Fails first: remove the retry and the helper test for "first fails, second ok" fails.
