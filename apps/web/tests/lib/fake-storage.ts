import { afterEach, beforeEach, vi } from 'vitest';

/**
 * テストのあいだ、localStorage を Map に差し替える。返す Map は、テストごとに空にして使い回す
 * （名簿の保存 #132 と、デバッグモード #165 のテストで使う）
 */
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
