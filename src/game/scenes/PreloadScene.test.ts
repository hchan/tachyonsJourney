import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { Scene: class {} } }));

const { queueManifest } = await import('./PreloadScene');
const { AUDIO_KEYS, IMAGE_KEYS, SPRITESHEET_KEYS } = await import('../assets');

describe('queueManifest', () => {
  it('queues every manifest image, spritesheet and audio key', () => {
    const queued: string[] = [];
    const record = (key: string): unknown => queued.push(key);
    const load = {
      setPath: vi.fn(),
      image: record,
      spritesheet: record,
      audio: record,
    };
    queueManifest(load as never);
    expect(queued.sort()).toEqual([...IMAGE_KEYS, ...SPRITESHEET_KEYS, ...AUDIO_KEYS].sort());
    expect(load.setPath).toHaveBeenCalledOnce();
  });
});
