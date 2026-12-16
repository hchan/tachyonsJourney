---
id: T-1372
title: risk: bad git ref exits 2 with git error
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/risk.test.ts]
---
## Goal
Add a test in a temp repo under ~/.scratch: "risk.ts nosuch HEAD" exits 2 and prints the git error. Test only; report any bug as T-new-*.
