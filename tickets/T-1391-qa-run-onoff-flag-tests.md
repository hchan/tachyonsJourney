---
id: T-1391
title: qa run: test every on-off flag with =x
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/qa/run.test.ts]
---
## Goal
Review of T-1385 to T-1389: only --update=true is tested for the 'takes no value' message. Add cases for --local, --remote, --debug and --reduced with =x expecting /takes no value/, using the existing no-build pattern (--local --dist no-such-dir). Tests must not build or start Chrome.
