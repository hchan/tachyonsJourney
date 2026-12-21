import { describe, expect, it } from 'vitest';
import { ch09 } from './ch09-smartest-man';
import { ch11 } from './ch11-war-within-the-universe';
import { ch12 } from './ch12-you-found-me';

describe('ch09, ch11 and ch12 art and missions', () => {
  it('ch09 art', () => {
    expect(ch09.art).toEqual({
      backdrop: 'lensing',
      props: [{ id: 'blackboard', slot: 'foreground' }],
      cast: ['tachyon'],
    });
  });

  it('ch11 art', () => {
    expect(ch11.art).toEqual({
      backdrop: 'cosmic-web',
      props: [
        { id: 'distant-star', slot: 'background' },
        { id: 'asteroid', slot: 'foreground' },
      ],
      cast: ['tachyon'],
    });
  });

  it('ch12 art', () => {
    expect(ch12.art).toEqual({
      backdrop: 'wormhole',
      props: [{ id: 'cosmic-string', slot: 'center' }],
      cast: ['tachyon', 'tera'],
    });
  });

  it('ch12 mission', () => {
    expect(ch12.miniGame!.mission).toBe('Follow the string to whoever is answering.');
  });
});
