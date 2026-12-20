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

  test('シナリオの仲間から加わった冒険者も読む。元データに無い札を持つ仲間は除く（#147）', () => {
    const act = book.jobs[0]?.acts[0] ?? '';
    const mina = {
      name: 'ミナ',
      text: '',
      from: '洞窟',
      adventurer: { origin, hp: 3, mp: 0, speed: 6, cards: [], acts: [act] },
    };
    const odd = { ...mina, name: 'ギル', adventurer: { ...mina.adventurer, acts: ['nope'] } };
    saveRoster({ list: [a, mina, odd], party: [0, 1, 2] });
    expect(loadRoster(book)).toEqual({ list: [a, mina], party: [0, 1] });
  });
  test('何も無ければ、空の名簿', () => {
    expect(loadRoster(book)).toEqual({ list: [], party: [] });
  });
  test('残した名簿を、そのまま読む', () => {
    saveRoster({ list: [a, b], party: [1, 0] });
    expect(loadRoster(book)).toEqual({ list: [a, b], party: [1, 0] });
  });
  test('パーティーを作る前の保存（current の1人）は、その1人のパーティーにする（#147）', () => {
    stored.set('cartagraph.roster', JSON.stringify({ list: [a, b], current: 1 }));
    expect(loadRoster(book)).toEqual({ list: [a, b], party: [1] });
  });
  test('名簿の前の1人だけの保存は、名簿の一人目にし、残すときに消す', () => {
    stored.set('cartagraph.character', JSON.stringify(a));
    const r = loadRoster(book);
    expect(r).toEqual({ list: [a], party: [0] });
    saveRoster(r);
    expect(stored.has('cartagraph.character')).toBe(false);
  });
  test('元データに無い生まれの冒険者や、壊れた保存は、無かったことにする', () => {
    saveRoster({ list: [{ ...a, origin: 'nowhere' }, b], party: [0, 1] });
    expect(loadRoster(book)).toEqual({ list: [b], party: [0] });
    saveRoster({ list: [a, { ...a, job: 'nobody' }, b], party: [2, 1, 0] });
    expect(loadRoster(book)).toEqual({ list: [a, b], party: [1, 0] });
    saveRoster({ list: [{ ...a, job: 'nobody' }, b], party: [0] });
    expect(loadRoster(book)).toEqual({ list: [b], party: [0] });
    stored.set('cartagraph.roster', '{');
    expect(loadRoster(book)).toEqual({ list: [], party: [] });
  });
});
