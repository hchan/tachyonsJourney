---
id: T-1879
title: The startup chunk has no size limit any more
kind: ci
status: ready
chapter: none
parent: none
priority: high
size: S
model: opus
depends: []
files: [tools/ci/size-check.ts, tools/ci/size-check.test.ts, tools/ci/bundle-doc.test.ts, docs/BUNDLE-SIZE.md, docs/TESTING.md]
---
## Goal
Owner decision, 2026-12-24: drop the entry chunk's gzip limit (36.15 kB). It blocked a push of a green master at 37.23 kB. The size is still printed; the other limits stay.

## Acceptance
- [ ] An entry chunk of any size passes, and its row says "no limit". A test that fails without the change covers this.
- [ ] Every other budget still fails when exceeded.
- [ ] The docs say so.
- [ ] Gate green.
