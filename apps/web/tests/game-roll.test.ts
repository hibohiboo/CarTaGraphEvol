import { lastOf } from '@cartagraph/core/game/footprint/footprint.ts';
import { describe, expect, it } from 'vitest';
import { leaderOf } from '@cartagraph/core/game/party/members.ts';
import { startAs } from '@cartagraph/core/tests/start.ts';
import { handItems } from '../src/components/hand/hand.tsx';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import { playCard } from '@cartagraph/core/game/progress/card.ts';
import type { Dice } from '@cartagraph/core/game/dice.ts';
import { checkScenario } from '@cartagraph/core/scenario/check.ts';
import type { Card } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { book, character } from '@cartagraph/schema/tests/fixtures.ts';

const sword: Card = { id: 'sword', name: '斬る', kind: '力わざ', text: '' };
const friend: Card = { id: 'friend', name: '仲間の矢', kind: '力わざ', text: '' };
const push = book.cards.push;
if (!push) throw new Error('push');
const fixed = (d: Dice) => (): Dice => d;

const hp2 = { abilities: {}, hp: 2, mp: 0, speed: 6 };

function battle(): Scenario {
  return {
    id: 'battle',
    title: '戦い',
    summary: '',
    kind: 'exam',
    start: 'a',
    limit: { to: 'c' },
    companions: { ally: { name: '射手', text: '' } },
    beats: {
      a: {
        title: 'はじめ',
        text: [],
        situation: ['戦いの場'],
        deal: [{ group: '仲間', companion: 'ally', card: friend }],
        sceneCards: [
          {
            card: sword,
            outcome: {
              text: ['倒した'],
              to: 'b',
              from: 'seed',
              roll: {
                kind: '力わざ',
                target: 8,
                failure: { text: ['打たれた'], from: 'seed', hurt: 1 },
              },
            },
          },
        ],
        byCard: { friend: { text: ['矢が刺さった'], from: 'seed' } },
        byKind: { 力わざ: { text: ['転んだ'], from: 'seed', hurt: 2 } },
      },
      b: { title: '勝ち', text: [], sceneCards: [], byCard: {}, byKind: {}, end: true },
      c: { title: '倒れた', text: [], sceneCards: [], byCard: {}, byKind: {}, end: true },
    },
  };
}

describe('判定・ダメージ・配られたカード（#42）', () => {
  it('整ったシナリオは問題なし', () => {
    expect(checkScenario(battle(), book)).toEqual([]);
  });
  it('シーンに入ると、配られたカードを持つ', () => {
    expect(startAs(battle(), character).held.map((h) => h.card.id)).toEqual(['friend']);
  });
  it('2d6 が目標以上なら成功の結果', () => {
    const next = playCard(startAs(battle(), character), sword, fixed([4, 4]));
    expect(next.beatId).toBe('b');
    expect(lastOf(next)?.roll).toEqual({
      kind: '力わざ',
      dice: [4, 4],
      bonus: 1,
      target: 8,
      ok: true,
    });
    expect(lastOf(next)?.at).toEqual(['beats', 'a', 'sceneCards', 0, 'outcome']);
  });
  it('目標に届かなければ失敗の結果になり、ダメージを受ける', () => {
    const next = playCard(startAs(battle(), character, hp2), sword, fixed([3, 3]));
    expect(next.beatId).toBe('a');
    expect(lastOf(next)?.outcome.text).toEqual(['打たれた']);
    expect(lastOf(next)?.at).toEqual(['beats', 'a', 'sceneCards', 0, 'outcome', 'roll', 'failure']);
    expect(leaderOf(next.party).hp).toBe(1);
  });
  it('HP が0になったら倒れ、倒れたときの行き先へ行く（#100）', () => {
    const next = playCard(startAs(battle(), character, hp2), push);
    expect(leaderOf(next.party).hp).toBe(0);
    expect(lastOf(next)?.fell).toBe(true);
    expect(next.beatId).toBe('c');
  });
  it('配られたカードには、種類では応じない。応じないカードは並ばない（#74）', () => {
    const s = battle();
    if (s.beats.a) s.beats.a.byCard = {};
    const play = startAs(s, character);
    const items = handItems(currentBeat(play), [push], [], play.held);
    expect(items.map((x) => (x.type === 'card' ? [x.card.id, x.group] : 'blank'))).toEqual([
      ['sword', 'このシーンの行動'],
      ['push', '手札'],
      'blank',
    ]);
  });
  it('ダメージを受ける結果があるのに倒れたときの行き先が無い、その行き先のシーンが無い', () => {
    const { limit: _, ...noLimit } = battle();
    expect(checkScenario(noLimit, book).map((p) => p.rule)).toContain('limit-needs-hurt');
    const s = { ...battle(), limit: { to: 'x' } };
    expect(checkScenario(s, book).map((p) => p.rule)).toContain('target-exists');
  });
  it('判定の失敗が先へ進まずダメージも受けなければ、進めるカードにならない', () => {
    const s = battle();
    const o = s.beats.a?.sceneCards[0]?.outcome.roll;
    if (o) o.failure = { text: [''], from: 'seed' };
    expect(checkScenario(s, book).map((p) => p.rule)).toContain('can-advance');
  });
});
