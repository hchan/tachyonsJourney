# Linux visual baselines

`tools/qa/suites/visual.ts` compares still screens against PNGs here. Only Linux baselines are
committed, because fonts and rasterisation differ per OS. None exist yet: the suite was written on
macOS. Generate them on Linux with `corepack pnpm qa visual --update`, then commit the PNGs.
Until then the visual suite fails on Linux ("no baseline") and skips elsewhere.
