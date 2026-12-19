import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FakeNode } from './testing/sceneHarness';

const { FakeDocument } = await import('./testing/sceneHarness');
const { introLine } = await import('./introLine');

function setup(): { parent: FakeNode } {
  const doc = new FakeDocument();
  vi.stubGlobal('document', doc);
  return { parent: doc.body };
}
afterEach(() => vi.unstubAllGlobals());

describe('introLine', () => {
  it('adds a data-mini-intro paragraph with the intro text and returns it', () => {
    const { parent } = setup();
    const p = introLine({ intro: 'Fossils are old.' }, parent as unknown as HTMLElement);
    expect(p).not.toBeNull();
    expect(parent.children).toHaveLength(1);
    const node = parent.children[0]!;
    expect(node.tag).toBe('p');
    expect(node.attrs['data-mini-intro']).toBe('');
    expect(node.textContent).toBe('Fossils are old.');
  });

  it('adds the game own attribute when given', () => {
    const { parent } = setup();
    introLine({ intro: 'Hi' }, parent as unknown as HTMLElement, 'data-x-intro');
    expect(parent.children[0]!.attrs['data-x-intro']).toBe('');
  });

  it.each([undefined, '', '   '])('adds nothing for intro %j', (intro) => {
    const { parent } = setup();
    expect(introLine({ intro }, parent as unknown as HTMLElement)).toBeNull();
    expect(parent.children).toHaveLength(0);
  });
});
