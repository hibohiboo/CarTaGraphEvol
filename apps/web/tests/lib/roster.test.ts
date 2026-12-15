import { describe, expect, test } from 'vitest';
import type { Character } from '@cartagraph/core/card/types.ts';
import { addTo, currentOf, EMPTY_ROSTER, pickFrom, removeCurrent } from '../../src/lib/roster.ts';

const a: Character = { name: 'アル', origin: 'port', job: 'sword' };
const b: Character = { name: 'ベル', origin: 'port', job: 'sword' };

describe('冒険者の名簿（#132）', () => {
  test('空の名簿には、使う冒険者がいない', () => {
    expect(currentOf(EMPTY_ROSTER)).toBeUndefined();
  });
  test('登録すると、その冒険者を使う', () => {
    const r = addTo(addTo(EMPTY_ROSTER, a), b);
    expect(r.list).toEqual([a, b]);
    expect(currentOf(r)).toBe(b);
  });
  test('替えられる。名簿に無い位置には替えない', () => {
    const r = addTo(addTo(EMPTY_ROSTER, a), b);
    expect(currentOf(pickFrom(r, 0))).toBe(a);
    expect(pickFrom(r, 2)).toBe(r);
    expect(pickFrom(r, -1)).toBe(r);
  });
  test('外すと、最初の冒険者を使う。最後の1人を外すと空になる', () => {
    const r = removeCurrent(addTo(addTo(EMPTY_ROSTER, a), b));
    expect(r).toEqual({ list: [a], current: 0 });
    expect(currentOf(removeCurrent(r))).toBeUndefined();
  });
});
