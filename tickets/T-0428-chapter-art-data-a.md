---
id: T-0428
title: Chapter art data for chapters 2-4
kind: content
status: ready
chapter: all
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapterArt.test.ts]
---

## Goal

Give chapters 2-4 an `art` entry (type `ChapterArt` in src/story/types.ts) so the 3D stage shows something: a backdrop id from `bigbang-glow`, `nebula`, `planet`, `galaxies`, `star-core` and cast ids from `tachyon`, `tera`, `harry`, `helen`, `garry`, `garry-green`, matching who is in each chapter (read the chapter text and docs/story/CAST.md). `props: []` for now.

New `src/story/chapterArt.test.ts`: every chapter's art uses only those known ids (keep the lists in the test). Chapter 1 is done by T-0424; chapters 5-12 come later. Do not touch src/story/types.ts. Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`.

## Acceptance

- The test fails first (no art), then passes. Gate exits 0.
