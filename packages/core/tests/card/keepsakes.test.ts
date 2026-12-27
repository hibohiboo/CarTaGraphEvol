import { describe, expect, it } from 'vitest';
import { addKeepsakes, findKeepsakes, keepingsOf } from '../../src/card/keepsakes.ts';
import { abilitiesOf, handOf } from '../../src/card/character.ts';
import { book } from '../cave.ts';

const card = (id: string) => ({ id, name: id, text: '' });
const [a, b] = [card('a'), card('b')];

describe('思い出のカード（#222）', () => {
  it('見つけた人ごとにまとめ、同じカードは1枚にする。見つけていない人は並べない', () => {
    const once = findKeepsakes(undefined, [a], 1).keepsakes;
    const twice = findKeepsakes(once, [a, b], 1).keepsakes;
    expect(keepingsOf(twice, [{ name: 'リオ' }, { name: 'ミオ' }])).toEqual([
      { by: 1, name: 'ミオ', cards: [a, b] },
    ]);
    expect(findKeepsakes(undefined, undefined, 0)).toEqual({});
  });
  it('持っているカードは重ねない', () => {
    const have = [a];
    expect(addKeepsakes(have, [a])).toBe(have);
    expect(addKeepsakes(have, [a, b])).toEqual([a, b]);
  });
  it('手札に入らず、能力値も変えない', () => {
    const child = { name: 'リオ' };
    const kept = { ...child, keepsakes: [a, b] };
    expect(handOf(book, kept)).toEqual(handOf(book, child));
    expect(abilitiesOf(book, kept)).toEqual(abilitiesOf(book, child));
  });
});
