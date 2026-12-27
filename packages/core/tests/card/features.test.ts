import { describe, expect, it } from 'vitest';
import type { CharacterBook } from '@cartagraph/schema/game/card.ts';
import type { Scenario } from '@cartagraph/schema/game/scenario.ts';
import { book as base, character, scenario } from '@cartagraph/schema/tests/fixtures.ts';
import { ABILITY_MAX, abilitiesOf, handOf } from '../../src/card/character.ts';
import { adopt, featureOf, findFeatures, offersOf } from '../../src/card/features.ts';
import { beginParty, playAct, playCard, playMove } from '../../src/game/play.ts';
import { trailOf } from '../../src/game/trail.ts';
import { checkScenario } from '../../src/scenario/check.ts';

const big = { id: 'big', name: '大柄', kind: '力', text: '' } as const;
const own = { id: 'trap-sense', name: '罠の勘', kind: '観察', text: '' } as const;
const book: CharacterBook = { ...base, features: { big } };

/** はじめのシーンのカード「進む」で、共通の特徴 big と、シナリオだけの特徴を見つけるシナリオ */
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

describe('特徴のカード（#161）', () => {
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
  it('id なら共通の特徴から引き、カードならそのまま。無い id は投げる', () => {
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
  it('カードを出した人が見つけ、遊んでいるあいだは知らせない', () => {
    const play = playCard(beginParty(finding(['big', own]), book, [character]), goCard);
    expect(play.found).toEqual([
      { feature: 'big', by: 0 },
      { feature: own, by: 0 },
    ]);
    expect(play.last?.outcome.text).toEqual(['進んだ']);
  });
  it('足跡には、どのカードの結果に特徴が書かれていたかと、カードを出した人を残す（#165）', () => {
    const play = playCard(beginParty(finding(['big', own]), book, [character]), goCard);
    const cards = trailOf(play, book).flatMap((t) => t.cards);
    expect(cards.map((c) => c.features)).toEqual([{ cards: [big, own], by: 'リオ' }]);
  });
  it('結末では、もう付けている特徴は選ばせない', () => {
    const found = [
      { feature: 'big', by: 0 },
      { feature: own, by: 0 },
    ];
    expect(offersOf(book, found, [adopt(character, big)])).toEqual([
      { by: 0, name: 'リオ', cards: [own] },
    ]);
    expect(offersOf(book, found, [[big, own].reduce(adopt, character)])).toEqual([]);
  });
});

const idsOf = (offers: ReturnType<typeof offersOf>) =>
  offers.map((o) => [o.name, ...o.cards.map((c) => c.id)]);
const mark = (id: string) => [{ ...own, id }];

/** 「進む」と、指示できる仲間ギルのいる戦闘に入るシナリオ。指示と、勝ち・負け・逃げのどれでも特徴が見つかる */
function battling(): Scenario {
  const s = finding(undefined);
  const { a, b } = s.beats;
  if (!a || !b) throw new Error('a・b');
  const moves = [{ name: 'かばう', count: 9, damage: 0, feature: mark('call') }];
  const gil = { name: 'ギル', text: '', command: true, battle: { hp: 9, speed: 9, moves } };
  const foe = {
    id: 'f',
    name: '狼',
    hp: 1,
    speed: 1,
    evade: 2,
    moves: [{ name: '噛む', count: 1, damage: 9 }],
  };
  const ends = { win: mark('win'), lose: mark('lose'), flee: mark('flee') };
  const deal = [{ group: '仲間' as const, companion: 'gil', card: { ...own, id: 'g' } }];
  return {
    ...s,
    companions: { gil },
    beats: {
      a: {
        ...a,
        deal,
        sceneCards: a.sceneCards.map((c) => ({ ...c, outcome: { ...c.outcome, to: 'fight' } })),
      },
      b,
      fight: {
        title: '戦い',
        text: [],
        sceneCards: [],
        byCard: {},
        byKind: {},
        battle: { foes: [foe], win: 'b', lose: 'b', flee: 'b', feature: ends },
      },
    },
  };
}

describe('戦闘で見つける特徴（#201）', () => {
  const party = [character, { ...character, name: 'ミオ' }];
  const led = () =>
    playMove(playCard(beginParty(battling(), book, party), goCard), 'gil', 'かばう');
  it('仲間への指示で見つけるのはリーダー、終わり方で見つけるのは全員', () => {
    const fled = playAct(led(), 'flee');
    expect(idsOf(offersOf(book, fled.found, party))).toEqual([
      ['リオ', 'call', 'flee'],
      ['ミオ', 'flee'],
    ]);
  });
  it('勝てば、勝ちに書いた特徴だけが見つかる', () => {
    const hit = book.acts.hit;
    if (!hit) throw new Error('hit');
    const won = playAct(led(), hit, undefined, () => [6, 6]);
    expect(won.found?.map((f) => f.feature)).toEqual(['call', 'win', 'win'].flatMap(mark));
  });
  it('足跡には、戦闘で見つけた特徴を1枚ずつ残す', () => {
    const fight = trailOf(playAct(led(), 'flee'), book).find((t) => t.battle);
    expect(fight?.battle?.features).toEqual(['call', 'flee'].flatMap(mark));
  });
});

describe('特徴の検査（#161）', () => {
  it('戦闘の終わり方と仲間の行動に書いた特徴（#201）も、無い id は問題', () => {
    expect(rules(battling())).toEqual([]);
    const s = battling();
    const { fight } = s.beats;
    if (!fight?.battle) throw new Error('fight');
    const battle = { ...fight.battle, feature: { win: ['none'] } };
    expect(rules({ ...s, beats: { ...s.beats, fight: { ...fight, battle } } })).toHaveLength(1);
    const moves = [{ name: '打つ', count: 1, damage: 1, feature: ['none'] }];
    const gil = { name: 'ギル', text: '', battle: { hp: 1, speed: 1, moves } };
    expect(rules({ ...s, companions: { gil } })).toHaveLength(1);
  });
  it('共通の特徴と、ほかのカードと重ならないシナリオだけの特徴なら、問題なし', () => {
    expect(rules(finding(['big', own]))).toEqual([]);
  });
  it('無い共通の特徴と、ほかのカードと重なる id は、問題', () => {
    const clash = { ...own, id: 'push' };
    expect(rules(finding(['none', clash])).map((p) => p.rule)).toEqual([
      'features-exist',
      'features-exist',
    ]);
  });
  it('シーンは、特徴のカードに応じられる', () => {
    const s = finding([own]);
    const a = s.beats.a;
    if (!a) throw new Error('a');
    const byCard = { ...a.byCard, big: a.byCard.talk!, 'trap-sense': a.byCard.talk! };
    expect(rules({ ...s, beats: { ...s.beats, a: { ...a, byCard } } })).toEqual([]);
  });
});
