import { describe, expect, it } from 'vitest';
import type { Scenario } from '@cartagraph/schema/game/scenario.ts';
import { beat, book, character, ending } from '@cartagraph/schema/tests/fixtures.ts';
import { abilitiesOf } from '../../src/card/character.ts';
import { playCard, startPlay, type Dice } from '../../src/game/play.ts';

const fixed = (d: Dice) => (): Dice => d;

/** 観察の場面の札で、目標 8 の判定をする小さなシナリオ */
function search(): Scenario {
  return {
    id: 'search',
    title: '探す',
    summary: '',
    kind: 'exam',
    mood: 'て',
    start: 'a',
    beats: {
      a: beat({
        title: 'はじめ',
        situation: ['探す場'],
        sceneCards: [
          {
            card: { id: 'search', name: '探す', kind: '観察', text: '' },
            outcome: {
              text: ['見つけた'],
              to: 'b',
              from: 'seed',
              roll: { target: 8, failure: { text: ['見つからない'], from: 'seed' } },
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
  it('手札にある、その系統の札の枚数', () => {
    // 手札：押す（力）・話す（話術）・のぞく（観察）
    expect(abilitiesOf(book, character)).toEqual({ 力: 1, 話術: 1, 観察: 1 });
  });
  it('判定では、出した場面の札の系統の能力値を 2d6 に足す', () => {
    const play = startPlay(search(), character, { abilities: { 観察: 2 }, hp: 3, mp: 0, speed: 6 });
    const done = playCard(play, searchCard, fixed([3, 3]));
    expect(done.last?.roll).toEqual({ dice: [3, 3], bonus: 2, target: 8, ok: true });
    expect(done.beatId).toBe('b');
  });
  it('その系統の能力値が無ければ、足さない', () => {
    const play = startPlay(search(), character, { abilities: { 力: 3 }, hp: 3, mp: 0, speed: 6 });
    const done = playCard(play, searchCard, fixed([3, 3]));
    expect(done.last?.roll).toEqual({ dice: [3, 3], bonus: 0, target: 8, ok: false });
    expect(done.beatId).toBe('a');
  });
});
