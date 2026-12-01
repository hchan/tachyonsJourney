/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'core-purity',
      comment: 'src/core and src/story are pure: no phaser, three, game, three or ui code.',
      severity: 'error',
      from: { path: '^src/(core|story)/' },
      to: { path: ['node_modules/(phaser|three)/', '^src/(game|three|ui)/'] },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
  },
};
