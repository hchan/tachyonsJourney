import { expect, it } from 'vitest';
import { CORE_READY } from './index';

it('exports the core placeholder', () => {
  expect(CORE_READY).toBe(true);
});
