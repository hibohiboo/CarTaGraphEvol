import { lastOf } from '../../src/game/footprint/footprint.ts';
import { describe, expect, it } from 'vitest';
import { startAs } from '../start.ts';
import type { Scenario } from '@cartagraph/schema/game/scenario.ts';
import { beat, book, character, ending } from '@cartagraph/schema/tests/fixtures.ts';
import type { Card } from '../../src/card/types.ts';
import { abilitiesOf, upText } from '../../src/card/character.ts';
import { adopt } from '../../src/card/features.ts';
import { playCard } from '../../src/game/progress/card.ts';
import type { Dice } from '../../src/game/dice.ts';

const fixed = (d: Dice) => (): Dice => d;

function search(): Scenario {
  return {
    id: 'search',
    title: '探す',
    summary: '',
    kind: 'exam',
    start: 'a',
    beats: {
      a: beat({
        title: 'はじめ',
        situation: ['探す場'],
        sceneCards: [
          {
            card: { id: 'search', name: '探す', text: '' },
            outcome: {
              text: ['見つけた'],
              to: 'b',
              from: 'seed',
              roll: { kind: '観察', target: 8, failure: { text: ['見つからない'], from: 'seed' } },
            },
          },
        ],
      }),
      b: ending(),
    },
  };
}
const searchCard = search().beats.a?.sceneCards[0]?.card;
if (!searchCard) throw new Error('search');

describe('能力値（#72）', () => {
  it('基本値は職業から。特徴のカードの分だけ、増えたり減ったりするが、1より下がらない', () => {
    expect(abilitiesOf(book, character)).toEqual({ 筋力: 3, 敏捷: 3, 知力: 3, 魅力: 3, 知覚: 3 });
    const jobs = book.jobs.map((j) => ({ ...j, abilities: { 筋力: 6 } }));
    expect(abilitiesOf({ ...book, jobs }, character)).toMatchObject({ 筋力: 6, 敏捷: 3 });
    const big: Card = {
      id: 'big',
      name: '大柄',
      kind: '力わざ',
      text: '',
      up: { 筋力: 2, 敏捷: -4 },
    };
    expect(abilitiesOf(book, adopt(character, big))).toMatchObject({ 筋力: 5, 敏捷: 1 });
    expect(upText(big)).toBe('筋力＋2・敏捷−4');
  });
  it('子供は、すべて3から始まる', () => {
    expect(new Set(Object.values(abilitiesOf(book, { name: 'リオ' })))).toEqual(new Set([3]));
  });
  it('判定では、出した行動カードの種類に対応する能力値÷3（切り上げ）を 2d6 に足す', () => {
    const play = startAs(search(), character, { abilities: { 知覚: 4 }, hp: 3, mp: 0, speed: 6 });
    const done = playCard(play, searchCard, fixed([3, 3]));
    expect(lastOf(done)?.roll).toEqual({
      kind: '観察',
      dice: [3, 3],
      bonus: 2,
      target: 8,
      ok: true,
    });
    expect(done.beatId).toBe('b');
  });
  it('対応しない能力値は足さない。能力値がいちばん低くても、1は足す', () => {
    const play = startAs(search(), character, {
      abilities: { 筋力: 9, 知覚: 1 },
      hp: 3,
      mp: 0,
      speed: 6,
    });
    const done = playCard(play, searchCard, fixed([3, 3]));
    expect(lastOf(done)?.roll).toEqual({
      kind: '観察',
      dice: [3, 3],
      bonus: 1,
      target: 8,
      ok: false,
    });
    expect(done.beatId).toBe('a');
  });
});
