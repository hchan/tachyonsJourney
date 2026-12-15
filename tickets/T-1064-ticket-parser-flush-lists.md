---
id: T-1064
title: parseTicket drops YAML lists with no indentation
kind: ci
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/ticketfiles.ts, tools/ci/ticketfiles.test.ts]
---
## Goal
files: / depends: followed by '- src/a.ts' lines with no leading spaces is valid YAML but parseTicket returns []; readyPack could dispatch before a dependency is done. Accept unindented items; a lone '-' line must not count as an item. Fails first: that front matter yields files ['src/a.ts','src/b.ts'] and fills depends.
