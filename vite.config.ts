import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  build: {
    // Phaser is one big library (about 1.4 MB raw) in its own chunk, so the warning limit sits
    // above it. The real budgets live in tools/ci/size-check.ts (T-0094, T-0274).
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'phaser', test: /node_modules[\\/]phaser[\\/]/ },
            // GLTFLoader, meshopt decoder and the like: loaded only when a GLB is fetched (T-0440).
            // Listed before 'three' so the more specific pattern wins.
            { name: 'three-extras', test: /node_modules[\\/]three[\\/]examples[\\/]jsm[\\/]/ },
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
