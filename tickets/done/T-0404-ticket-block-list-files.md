---
id: T-0404
title: Ticket parser reads block-list files and depends
kind: ci
status: done
chapter: none
size: S
model: sonnet
depends: []
files: [tools/ci/ticketfiles.ts, tools/ci/ticketfiles.test.ts, tools/ci/tickets.ts, tools/ci/tickets.test.ts]
---

## Goal

`parseTicket` in `tools/ci/ticketfiles.ts` reads `files:` and `depends:` only as inline arrays (`files: [a, b]`). 21 tickets (T-0382 onward) use a YAML block list:

```
files:
  - src/a.ts
  - src/b.ts
```

These parse as `[]`. So `land.ts` warned every changed file as "outside the ticket's files" (T-0398, T-0403), and `tickets:ready` skips them as "ready without files".

1. `parseTicket`: when `files:` or `depends:` has an empty value, collect the following indented `- item` lines (any indent, optional quotes, `none` ignored) until the next non-indented key. Inline arrays keep working. `fields[key]` may stay as it is.
2. `tickets.ts` lint: report a `ready` or `in-progress` ticket whose `files:` key is present but parses to nothing, with its id.
3. Tests in `ticketfiles.test.ts` (block list, inline, CRLF, `depends` block list, block followed by another key) and one in `tickets.test.ts` for the lint.

Do not edit any ticket file. Do NOT run Prettier outside these files.

## Acceptance

- `parseTicket` on `tickets/done/T-0398-minigame-text-scale-b.md` returns its six files.
- The new tests fail first, then pass. `corepack pnpm gate` exits 0.
