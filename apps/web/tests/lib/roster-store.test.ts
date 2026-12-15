import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { book } from '../../src/app/data.ts';
import { loadRoster, saveRoster } from '../../src/lib/roster-store.ts';

const origin = book.origins[0]?.id ?? '';
const job = book.jobs[0]?.id ?? '';
const a = { name: 'アル', origin, job };
const b = { name: 'ベル', origin, job };

describe('名簿の保存（#132）', () => {
  let stored: Map<string, string>;
  beforeEach(() => {
    stored = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => stored.get(k) ?? null,
      setItem: (k: string, v: string) => stored.set(k, v),
      removeItem: (k: string) => stored.delete(k),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('何も無ければ、空の名簿', () => {
    expect(loadRoster(book)).toEqual({ list: [], current: 0 });
  });
  test('残した名簿を、そのまま読む', () => {
    saveRoster({ list: [a, b], current: 1 });
    expect(loadRoster(book)).toEqual({ list: [a, b], current: 1 });
  });
  test('名簿の前の1人だけの保存は、名簿の一人目にし、残すときに消す', () => {
    stored.set('cartagraph.character', JSON.stringify(a));
    const r = loadRoster(book);
    expect(r).toEqual({ list: [a], current: 0 });
    saveRoster(r);
    expect(stored.has('cartagraph.character')).toBe(false);
  });
  test('元データに無い生まれの冒険者や、壊れた保存は、無かったことにする', () => {
    saveRoster({ list: [{ ...a, origin: 'nowhere' }, b], current: 1 });
    expect(loadRoster(book)).toEqual({ list: [b], current: 0 });
    saveRoster({ list: [a, { ...a, job: 'nobody' }, b], current: 2 });
    expect(loadRoster(book)).toEqual({ list: [a, b], current: 1 });
    stored.set('cartagraph.roster', '{');
    expect(loadRoster(book)).toEqual({ list: [], current: 0 });
  });
});
