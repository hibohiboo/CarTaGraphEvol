import { describe, expect, it } from 'vitest';
import type { CharacterBook } from '@cartagraph/schema/game/card.ts';
import type { Scenario } from '@cartagraph/schema/game/scenario.ts';
import { book as base, character, scenario } from '@cartagraph/schema/tests/fixtures.ts';
import { ABILITY_MAX, abilitiesOf, handOf } from '../../src/card/character.ts';
import { adopt, choicesOf, featureOf, findFeatures } from '../../src/card/features.ts';
import { beginParty, playCard } from '../../src/game/play.ts';
import { trailOf } from '../../src/game/trail.ts';
import { checkScenario } from '../../src/scenario/check.ts';

const big = { id: 'big', name: '大柄', kind: '力', text: '' } as const;
const own = { id: 'trap-sense', name: '罠の勘', kind: '観察', text: '' } as const;
const book: CharacterBook = { ...base, features: { big } };

/** はじめの場面の札「進む」で、共通の特徴 big と、シナリオだけの特徴を見つけるシナリオ */
function finding(
  feature: Scenario['beats'][string]['sceneCards'][number]['outcome']['feature'],
): Scenario {
  const s = scenario();
  const a = s.beats.a;
  if (!a) throw new Error('a');
  const go = a.sceneCards[0];
  if (!go) throw new Error('go');
  return {
    ...s,
    beats: {
      ...s.beats,
      a: { ...a, sceneCards: [{ ...go, outcome: { ...go.outcome, feature } }] },
    },
  };
}
const rules = (s: Scenario) =>
  checkScenario(s, book).filter((p) => p.rule === 'features-exist' || p.rule === 'known-cards');
const goCard = { id: 'go', name: '進む', kind: '身軽', text: '' } as const;

describe('特徴の札（#161）', () => {
  it('付けた特徴は手札に入り、能力値にも数える', () => {
    const ch = adopt(character, big);
    expect(handOf(book, ch).map((c) => c.id)).toEqual(['push', 'talk', 'peek', 'big']);
    expect(abilitiesOf(book, ch)['力']).toBe(2);
  });
  it('能力値は、特徴を集めても上限（ABILITY_MAX）より上がらない', () => {
    const many = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ ...big, id }));
    const ch = many.reduce((acc, f) => adopt(acc, f), character);
    expect(abilitiesOf(book, ch)['力']).toBe(ABILITY_MAX);
  });
  it('同じ特徴は、二度付けない', () => {
    const once = adopt(character, big);
    expect(adopt(once, big)).toBe(once);
  });
  it('id なら共通の特徴から引き、札ならそのまま。無い id は投げる', () => {
    expect(featureOf(book, 'big')).toBe(big);
    expect(featureOf(book, own)).toBe(own);
    expect(() => featureOf(book, 'none')).toThrow();
  });
  it('同じ人が同じ特徴を見つけても重ねない。見つけなければ found を付けない', () => {
    expect(findFeatures(undefined, undefined, 0)).toEqual({});
    const one = findFeatures(undefined, ['big'], 0).found;
    expect(findFeatures(one, ['big'], 0).found).toEqual([{ feature: 'big', by: 0 }]);
    expect(findFeatures(one, ['big'], 1).found).toHaveLength(2);
  });
  it('札を出した人が見つけ、遊んでいるあいだは知らせない', () => {
    const play = playCard(beginParty(finding(['big', own]), book, [character]), goCard);
    expect(play.found).toEqual([
      { feature: 'big', by: 0 },
      { feature: own, by: 0 },
    ]);
    expect(play.last?.outcome.text).toEqual(['進んだ']);
  });
  it('足跡には、どの札の結果に特徴が書かれていたかと、札を出した人を残す（#165）', () => {
    const play = playCard(beginParty(finding(['big', own]), book, [character]), goCard);
    const cards = trailOf(play, book).flatMap((t) => t.cards);
    expect(cards.map((c) => c.features)).toEqual([{ cards: [big, own], by: 'リオ' }]);
  });
  it('結末では、もう付けている特徴は選ばせない', () => {
    const found = [
      { feature: 'big', by: 0 },
      { feature: own, by: 0 },
    ];
    expect(choicesOf(book, found, [adopt(character, big)])).toEqual([{ card: own, by: 0 }]);
  });
});

describe('特徴の検査（#161）', () => {
  it('共通の特徴と、ほかの札と重ならないシナリオだけの特徴なら、問題なし', () => {
    expect(rules(finding(['big', own]))).toEqual([]);
  });
  it('無い共通の特徴と、ほかの札と重なる id は、問題', () => {
    const clash = { ...own, id: 'push' };
    expect(rules(finding(['none', clash])).map((p) => p.rule)).toEqual([
      'features-exist',
      'features-exist',
    ]);
  });
  it('場面は、特徴の札に応じられる', () => {
    const s = finding([own]);
    const a = s.beats.a;
    if (!a) throw new Error('a');
    const byCard = { ...a.byCard, big: a.byCard.talk!, 'trap-sense': a.byCard.talk! };
    expect(rules({ ...s, beats: { ...s.beats, a: { ...a, byCard } } })).toEqual([]);
  });
});
