import { describe, expect, it } from 'vitest';
import { safeStorage } from './safeStorage';
import type { StorageLike } from './save';

function boom(): StorageLike {
  const fail = (): never => {
    throw new Error('SecurityError');
  };
  return { getItem: fail, setItem: fail, removeItem: fail };
}

describe('safeStorage', () => {
  it('falls back to memory when access throws', () => {
    const s = safeStorage(() => {
      throw new Error('SecurityError');
    });
    expect(s.getItem('a')).toBeNull();
    s.setItem('a', '1');
    expect(s.getItem('a')).toBe('1');
    s.removeItem('a');
    expect(s.getItem('a')).toBeNull();
  });

  it('falls back when the calls throw', () => {
    const s = safeStorage(boom);
    s.setItem('k', 'v');
    expect(s.getItem('k')).toBe('v');
  });

  it('uses the real storage when it works', () => {
    const map = new Map<string, string>();
    const real: StorageLike = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => void map.set(k, v),
      removeItem: (k) => void map.delete(k),
    };
    const s = safeStorage(() => real);
    s.setItem('x', 'y');
    expect(map.get('x')).toBe('y');
    expect(s.getItem('x')).toBe('y');
  });
});
