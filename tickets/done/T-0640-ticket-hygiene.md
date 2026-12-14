---
id: T-0640
title: Ticket hygiene - stale statuses, bad priorities, duplicate id
kind: process
status: done
chapter: none
size: S
model: sonnet
priority: normal
depends: []
files: [tickets/done/T-0110-gpu-recon.md, tickets/done/T-0111-gpu-install.md, tickets/done/T-0116-art-job-client.md, tickets/done/T-0118-gpu-mesh-blender.md, tickets/done/T-0441-lazy-factbook-panel.md, tickets/done/T-0492-ending-screen-try-another.md, tickets/done/T-0465-chapterstage-backdrop-fade.md, tickets/done/T-0482-a11y-initial-focus.md, tickets/done/T-0483-a11y-single-live-region.md, tickets/done/T-0493-qa-choice-kind.md, tickets/done/T-0496-fusion-reduced-motion-tweens.md, tickets/done/T-0497-fusion-switch-kills-hydrogen-tween.md, tickets/T-0622-onnxruntime-cuda12.md, tickets/T-0642-onnxruntime-cuda12.md]
---

## Goal

Front matter only (plus one line in the body where a reason is needed). Main-session decision, 2026-12-01:

1. `done`: T-0110 (recon done; T-0616 recorded the install), T-0111 (art stack installed on the PC, T-0616), T-0118 (its files re-landed by T-0625; add "Landed via T-0625." to the body).
2. `dropped`, with a one-line reason in the body: T-0441 (superseded by T-0540), T-0492 (superseded by T-0446), T-0116 (superseded by T-0491 / `tools/ci/art-job.ts`).
3. `priority: medium` -> `normal` in T-0482, T-0483, T-0493, T-0496, T-0497.
4. T-0465: `depends` T-0427 -> T-0472 (T-0427 was re-landed as T-0472).
5. Duplicate id: `git mv tickets/T-0622-onnxruntime-cuda12.md tickets/T-0642-onnxruntime-cuda12.md` and set `id: T-0642`. Update any reference to it in tickets/ (grep for `onnxruntime-cuda12`).

Do not touch any other ticket. Do NOT run Prettier.

## Acceptance

- [ ] `corepack pnpm tickets:lint` no longer reports these tickets (T-0045 and T-0055 may remain: owner decisions).
- [ ] `corepack pnpm gate` exits 0.
