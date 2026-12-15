---
id: T-1344
title: Input still works after Try again contract
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/retryLive.contract.test.ts]
---
## Goal
allGames.contract.test.ts checks Try again closes the panel but not that input still works after. After a miss and Try again, a game key must still change state and a second miss must show Skip. Every mapped scene; a stub that leaves input off after retry must fail.
Test first. If a real game fails the new contract, do not grow this ticket: report a T-new-* fix follow-up and mark that game as a documented exemption with the ticket id. Private-field probes are allowed through a typed cast.
