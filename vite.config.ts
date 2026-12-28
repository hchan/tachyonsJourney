import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  build: {
    // Phaser is one big library (about 1.4 MB raw) in its own chunk, so the warning limit sits
    // above it. tools/ci/size-check.ts reports the sizes, with no limit (T-1879).
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'phaser', test: /node_modules[\\/]phaser[\\/]/ },
            // GLTFLoader, meshopt decoder and the like: loaded only when a GLB is fetched (T-0440).
            // T-0472: 'three' comes first and its test excludes examples/jsm. With the broader test
            // second (T-0440 order), Rolldown pulled all of three, core included, into three-extras.
            { name: 'three', test: /node_modules[\\/]three[\\/](?!examples[\\/]jsm[\\/])/ },
            { name: 'three-extras', test: /node_modules[\\/]three[\\/]examples[\\/]jsm[\\/]/ },
            // T-0552: story data in its own startup chunk, so it no longer inflates the entry chunk.
            // T-0612: panel-only data (glossary, discoveries, cosmicCalendar) is excluded so it
            // stays in the lazy panel chunks. T-1716: miniGameLines is excluded too, so mini-game
            // sentences go into the lazy mini-game chunks.
            {
              name: 'story',
              test: /[\\/]src[\\/]story[\\/](?!(?:glossary|discoveries|cosmicCalendar|miniGameLines)\.ts)/,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // The long memory tests pass the default 5 s on a busy computer. A test that hangs still fails, only later.
    testTimeout: 30_000,
  },
});
