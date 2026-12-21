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

  function flaky(failOn: 'getItem' | 'setItem' | 'removeItem') {
    const map = new Map<string, string>();
    const calls = { getItem: 0, setItem: 0, removeItem: 0 };
    let broken = false;
    const real: StorageLike = {
      getItem: (k) => {
        calls.getItem++;
        if (broken && failOn === 'getItem') throw new Error('boom');
        return map.get(k) ?? null;
      },
      setItem: (k, v) => {
        calls.setItem++;
        if (broken && failOn === 'setItem') throw new Error('boom');
        map.set(k, v);
      },
      removeItem: (k) => {
        calls.removeItem++;
        if (broken && failOn === 'removeItem') throw new Error('boom');
        map.delete(k);
      },
    };
    return { real, map, calls, breakIt: () => void (broken = true) };
  }

  it('never calls real storage again after the first throw', () => {
    const f = flaky('setItem');
    const s = safeStorage(() => f.real);
    s.setItem('a', '1');
    f.breakIt();
    s.setItem('b', '2');
    expect(f.calls.setItem).toBe(2);
    s.setItem('c', '3');
    s.removeItem('c');
    s.getItem('a');
    expect(f.calls).toEqual({ getItem: 0, setItem: 2, removeItem: 0 });
    expect(s.getItem('b')).toBe('2');
  });

  it('after removeItem throws, later set and remove use memory', () => {
    const f = flaky('removeItem');
    const s = safeStorage(() => f.real);
    f.breakIt();
    s.removeItem('k');
    s.setItem('k', 'v');
    expect(s.getItem('k')).toBe('v');
    s.removeItem('k');
    expect(s.getItem('k')).toBeNull();
    expect(f.calls.removeItem).toBe(1);
  });

  it('a read that fails mid-session switches to memory for good', () => {
    const f = flaky('getItem');
    const s = safeStorage(() => f.real);
    s.setItem('a', '1');
    expect(s.getItem('a')).toBe('1');
    f.breakIt();
    expect(s.getItem('a')).toBe('1');
    s.setItem('a', '2');
    expect(s.getItem('a')).toBe('2');
    expect(f.map.get('a')).toBe('1');
    expect(f.calls.setItem).toBe(1);
  });

  it('earlier saves stay readable after a setItem failure (full quota)', () => {
    const f = flaky('setItem');
    const s = safeStorage(() => f.real);
    s.setItem('save', 'v1');
    f.breakIt();
    s.setItem('other', 'x');
    expect(s.getItem('save')).toBe('v1');
    expect(s.getItem('other')).toBe('x');
  });

  it('a removed key stays removed after a later failure', () => {
    const f = flaky('getItem');
    const s = safeStorage(() => f.real);
    s.setItem('a', '1');
    s.removeItem('a');
    f.breakIt();
    expect(s.getItem('a')).toBeNull();
  });

  it('a value overwritten before the failure reads as the latest', () => {
    const f = flaky('getItem');
    const s = safeStorage(() => f.real);
    s.setItem('a', '1');
    s.setItem('a', '2');
    f.breakIt();
    expect(s.getItem('a')).toBe('2');
  });

  it('a value only read stays readable after a getItem failure', () => {
    const f = flaky('getItem');
    f.map.set('fb', 'old');
    const s = safeStorage(() => f.real);
    expect(s.getItem('fb')).toBe('old');
    f.breakIt();
    expect(s.getItem('fb')).toBe('old');
  });

  it('a value only read stays readable after a setItem (quota) failure', () => {
    const f = flaky('setItem');
    f.map.set('fb', 'old');
    const s = safeStorage(() => f.real);
    expect(s.getItem('fb')).toBe('old');
    f.breakIt();
    s.setItem('other', 'x');
    expect(s.getItem('fb')).toBe('old');
    expect(s.getItem('other')).toBe('x');
  });
});
