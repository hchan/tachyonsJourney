import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const pureBan = {
  paths: [
    { name: 'phaser', message: 'phaser is banned in src/core and src/story.' },
    { name: 'three', message: 'three is banned in src/core and src/story.' },
  ],
  patterns: [
    { group: ['phaser/*', 'three/*'], message: 'phaser and three are banned here.' },
    { group: ['**/game/**', '**/three/**'], message: 'src/game and src/three are banned here.' },
  ],
};

export default tseslint.config(
  {
    ignores: [
      'legacy/**',
      'dist/**',
      'node_modules/**',
      'coverage/**',
      '.claude/**',
      '.scratch/**',
      'tickets/**',
      'docs/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.js', '**/*.cjs'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['src/core/**/*.ts', 'src/story/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', pureBan] },
  },
  prettier,
);
