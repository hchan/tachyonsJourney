---
id: T-1068
title: tickets:lint warns when depends parses to nothing
kind: ci
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/tickets.ts, tools/ci/tickets.test.ts]
---
## Goal
A ticket whose front matter has a depends: key with list lines that parse to nothing is silently treated as having no dependencies, so readyPack could dispatch it early (found while reviewing T-1064). Lint reports it as a problem. Fails first: a fixture with an unparseable depends block.
