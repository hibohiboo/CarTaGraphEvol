import { describe, expect, it } from 'vitest';
import type { Dealt, Scenario } from '@cartagraph/schema/game/scenario.ts';
import { book } from '@cartagraph/schema/tests/fixtures.ts';
import { kindsOf } from '../src/card/character.ts';
import { metOf } from '../src/game/companions.ts';
import { checkScenario } from '../src/scenario/check.ts';

const arrow: Dealt = {
  group: '仲間',
  companion: 'mina',
  card: { id: 'arrow', name: 'ミナの光の矢', kind: '知恵', text: '' },
};
const ask: Dealt = {
  group: '仲間',
  companion: 'mina',
  card: { id: 'ask', name: 'ミナと相談する', kind: '話術', text: '' },
};
const map: Dealt = {
  group: '持ち物',
  card: { id: 'map', name: '地図', kind: '知恵', text: '' },
};

/** 仲間と持ち物を配るだけの小さなシナリオ */
function party(deal: Dealt[]): Scenario {
  return {
    id: 'party',
    title: '仲間',
    summary: '',
    start: 'a',
    companions: { mina: { name: 'ミナ', text: '光の術を使う' } },
    beats: {
      a: {
        title: 'はじめ',
        text: [],
        situation: ['仲間といる'],
        deal,
        sceneCards: [
          {
            card: { id: 'go', name: '進む', kind: '身軽', text: '' },
            outcome: { text: [], to: 'b', from: 'seed' },
          },
        ],
        byCard: {},
        byKind: {},
      },
      b: { title: 'おわり', text: [], sceneCards: [], byCard: {}, byKind: {}, end: true },
    },
  };
}

describe('仲間の冒険者証（#76）', () => {
  it('仲間の札を、人ごとにまとめる。持ち物は入れない', () => {
    const met = metOf(party([arrow, map, ask]), [arrow, map, ask]);
    expect(met.map((m) => [m.id, m.companion.name, m.cards.map((c) => c.id)])).toEqual([
      ['mina', 'ミナ', ['arrow', 'ask']],
    ]);
  });
  it('仲間の能力値は、その仲間の札の系統の枚数', () => {
    expect(kindsOf([arrow.card, ask.card])).toEqual({ 知恵: 1, 話術: 1 });
  });
  it('整ったシナリオは問題なし', () => {
    expect(checkScenario(party([arrow, ask, map]), book)).toEqual([]);
  });
  it('仲間の札に companion が無い、いない仲間を指す、持ち物に companion がある', () => {
    const { companion: _, ...noOne } = arrow;
    const problems = checkScenario(
      party([noOne, { ...ask, companion: 'nobody' }, { ...map, companion: 'mina' }]),
      book,
    ).filter((p) => p.rule === 'companion-cards');
    expect(problems).toHaveLength(3);
  });
});
