import { afterEach, beforeEach, vi } from 'vitest';

/** 返す Map は、テストごとに空にして使い回す */
export function fakeStorage(): Map<string, string> {
  const stored = new Map<string, string>();
  beforeEach(() => {
    stored.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => stored.get(k) ?? null,
      setItem: (k: string, v: string) => stored.set(k, v),
      removeItem: (k: string) => stored.delete(k),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  return stored;
}
