import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONFIRM_YES, startFromTitle, type TitleIo } from './matrix.ts';

function fake(buttons: string[]): { io: TitleIo; clicks: string[] } {
  const clicks: string[] = [];
  const io: TitleIo = {
    click: async (re) => {
      const hit = buttons.find((b) => new RegExp(re).test(b));
      if (hit) clicks.push(hit);
      return hit !== undefined;
    },
    appears: async (re) => buttons.some((b) => new RegExp(re).test(b)),
  };
  return { io, clicks };
}

test('a save exists: New game then the confirm Yes is clicked', async () => {
  const { io, clicks } = fake(['New game', 'Yes', 'No']);
  assert.equal(await startFromTitle(io), true);
  assert.deepEqual(clicks, ['New game', 'Yes']);
});

test('no save: New game alone, no confirm to answer', async () => {
  const { io, clicks } = fake(['New game']);
  assert.equal(await startFromTitle(io), true);
  assert.deepEqual(clicks, ['New game']);
});

test('only Continue: it is clicked', async () => {
  const { io, clicks } = fake(['Continue']);
  assert.equal(await startFromTitle(io), true);
  assert.deepEqual(clicks, ['Continue']);
});

test('no button at all reports false', async () => {
  assert.equal(await startFromTitle(fake([]).io), false);
});

test('the confirm label matches the Title text', () => {
  assert.match('Yes', new RegExp(CONFIRM_YES));
});
