import { describe, expect, test } from 'vitest';
import type { Character } from '@cartagraph/core/card/types.ts';
import {
  addTo,
  canJoin,
  currentOf,
  EMPTY_ROSTER,
  partyOf,
  removeCurrent,
  toggleMember,
} from '../../src/lib/roster.ts';

const ch = (name: string): Character => ({ name, origin: 'port', job: 'sword' });
const a = ch('アル');
const b = ch('ベル');
const c = ch('シオ');
const d = ch('ダン');
const five = [a, b, c, d, ch('エマ')].reduce(addTo, EMPTY_ROSTER);

describe('冒険者の名簿とパーティー（#132・#147）', () => {
  test('空の名簿には、リーダーがいない', () => {
    expect(currentOf(EMPTY_ROSTER)).toBeUndefined();
  });
  test('登録すると、空きがあればパーティーに入る。5人目からは控え', () => {
    expect(five.party).toEqual([0, 1, 2, 3]);
    expect(partyOf(five)).toEqual([a, b, c, d]);
    expect(currentOf(five)).toBe(a);
  });
  test('パーティーは4人まで。外せば、控えを入れられる', () => {
    expect(canJoin(five, 4)).toBe(false);
    expect(toggleMember(five, 4)).toBe(five);
    const out = toggleMember(five, 1);
    expect(out.party).toEqual([0, 2, 3]);
    expect(toggleMember(out, 4).party).toEqual([0, 2, 3, 4]);
  });
  test('最後の1人は、パーティーから外さない', () => {
    const one = addTo(EMPTY_ROSTER, ch('アル'));
    expect(toggleMember(one, 0)).toBe(one);
  });
  test('リーダーを名簿から外すと、次の人がリーダーになり、位置を付け直す', () => {
    const r = removeCurrent({ list: [a, b, c], party: [1, 2] });
    expect(r).toEqual({ list: [a, c], party: [1] });
    expect(currentOf(r)).toBe(c);
  });
  test('パーティーの最後の1人を外すと、名簿の最初の冒険者が入る。名簿が空なら空', () => {
    expect(removeCurrent({ list: [a, b], party: [1] })).toEqual({
      list: [a],
      party: [0],
    });
    expect(removeCurrent({ list: [a], party: [0] })).toEqual(EMPTY_ROSTER);
  });
});
