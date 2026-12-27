import { describe, expect, it } from 'vitest';
import { ch05 } from './ch05-goldilocks-zone';
import { ch06 } from './ch06-circle-of-life';
import { ch07 } from './ch07-a-planet-called-earth';
import { ch08 } from './ch08-dinosaurs-to-mammals';

describe('ch05 to ch08 art manifests', () => {
  it('ch05 art', () => {
    expect(ch05.art).toEqual({
      backdrop: 'star-system',
      props: [{ id: 'goldilocks-planet', slot: 'center' }],
      cast: ['tachyon', 'garry-green'],
    });
  });

  it('ch06 art', () => {
    expect(ch06.art).toEqual({
      backdrop: 'planet',
      props: [
        { id: 'white-dwarf', slot: 'sky' },
        { id: 'black-hole', slot: 'background' },
      ],
      cast: ['tachyon', 'garry-green'],
    });
  });

  it('ch07 art', () => {
    expect(ch07.art).toEqual({
      backdrop: 'galaxies',
      props: [{ id: 'earth', slot: 'center' }],
      cast: ['tachyon'],
    });
  });

  it('ch08 art', () => {
    expect(ch08.art).toEqual({
      backdrop: 'planet',
      props: [
        { id: 'acorn', slot: 'ground' },
        { id: 'acorn-tree', slot: 'center' },
      ],
      cast: ['tachyon', 'molly'],
    });
  });
});
