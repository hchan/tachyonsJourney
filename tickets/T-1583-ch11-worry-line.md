---
id: T-1583
title: Tachyon has a moment of worry in ch11
kind: content
chapter: 11
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch11-war-within-the-universe.test.ts]
---
## Goal
README ch11: Tachyon is shocked and loses his optimism when he learns space grows faster than even he can travel. The data stays cheerful ("How amazing is that?"), which weakens the lonely-to-reunited arc. Insert one new Tachyon line, id `ch11.beyond.2b`, between `ch11.beyond.2` and `ch11.beyond.3`. Recommended wording (owner may veto): "Wait. Then my friends are drifting farther away every day. Even I can't catch up." Keep it gentle; the existing `ch11.beyond.5` ("I'd better find someone to keep warm with") is the recovery. Tachyon is fictional, so "even I can't catch up" is a what-if; if the chapter tags facts, tag it so.
## Acceptance
- Fails first: the test checks `ch11.beyond.2b` exists, is spoken by tachyon, sits after beyond.2 and before beyond.5, and contains "farther away".
- The gate is green.
