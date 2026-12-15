---
id: T-1247
title: dist-refs resolves relative links and the review's majors
kind: bug
chapter: none
status: ready
priority: high
size: M
model: sonnet
depends: []
files: [tools/ci/dist-refs.ts, tools/ci/dist-refs.test.ts]
---
## Goal
Review of T-1243 found dist-refs exits 1 on the real build: index.html has href="privacy.html" and public/privacy.html has href="./", both correct relative links. Real repro: VITE_BASE=/tachyonsJourney/ corepack pnpm build into a dist under ~/.scratch, then node tools/ci/dist-refs.ts <dist> /tachyonsJourney/ must exit 0. Do not make the HTML links absolute.
- Resolve each link against the page's own URL (base + the html file's folder) with new URL, then check it lies inside base and the file exists.
- Tests use the real links (privacy.html, ./) and fail first.
- Parse srcset as a comma list; require whitespace or a tag name before the attribute (no data-src, xlink:href); skip <script> and <style> bodies.
- Any path ending in / maps to <path>/index.html.
- Walk nested dist folders (like size-check.ts).
- Allow mailto: and tel:; give external and protocol-relative links a clear "external URL" reason.
- Reject resolved paths outside dist; decodeURIComponent paths; require base to start and end with /.
- Honour <base href> if present (small).
Only these two files.
