/**
 * Storage that never throws. Pure: the caller passes a getter for the real
 * storage (e.g. () => window.localStorage). If getting it, or any call on it,
 * throws (private mode, blocked cookies), an in-memory store takes over.
 * Every successful real write and read is mirrored into memory, so earlier
 * saves and values only read stay readable after a later failure.
 */
import type { StorageLike } from './save';

export function safeStorage(get: () => StorageLike): StorageLike {
  const memory = new Map<string, string>();
  let real: StorageLike | null = null;
  try {
    real = get();
  } catch {
    real = null;
  }
  return {
    getItem(key) {
      if (real) {
        try {
          const value = real.getItem(key);
          if (value !== null) memory.set(key, value);
          return value;
        } catch {
          real = null;
        }
      }
      return memory.get(key) ?? null;
    },
    setItem(key, value) {
      if (real) {
        try {
          real.setItem(key, value);
          memory.set(key, value);
          return;
        } catch {
          real = null;
        }
      }
      memory.set(key, value);
    },
    removeItem(key) {
      if (real) {
        try {
          real.removeItem(key);
          memory.delete(key);
          return;
        } catch {
          real = null;
        }
      }
      memory.delete(key);
    },
  };
}
