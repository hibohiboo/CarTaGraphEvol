import { campaignIn, tryableIn, factsOf, tryHash, usesHp } from '../../src/scenario/facts.ts';
import type { Beat, Scenario } from '../../src/scenario/types.ts';

const beat: Beat = { title: 'て', text: [], sceneCards: [], byCard: {}, byKind: {} };
const fight: Beat = {
  ...beat,
  battle: {
    foes: [
      {
        id: 'wolf',
        name: '狼',
        hp: 1,
        speed: 1,
        evade: 7,
        moves: [{ name: '噛む', count: 1, damage: 1 }],
      },
    ],
    win: 'a',
    lose: 'a',
  },
};
const base: Scenario = {
  id: 't',
  title: 'て',
  summary: 'て',
  kind: 'exam',
  start: 'a',
  beats: { a: beat },
};

describe('貼り紙に並べるシナリオの情報（#187）', () => {
  it('人数を書かず、戦闘の無いシナリオは、1人・なし・短め', () => {
    expect(factsOf(base)).toEqual([
      { label: '人数', value: '1人' },
      { label: '戦闘', value: 'なし' },
      { label: '長さ', value: '短め' },
    ]);
  });

  it('HP を使うのは、戦闘か、倒れたときの行き先がある話だけ（#298）', () => {
    expect(usesHp(base)).toBe(false);
    expect(usesHp({ ...base, limit: { to: 'a' } })).toBe(true);
    expect(usesHp({ ...base, beats: { a: beat, b: fight } })).toBe(true);
  });

  it('戦闘のあるシーンが1つでもあれば「あり」。人数は幅で書く', () => {
    const s = { ...base, party: { min: 2, max: 4 }, beats: { a: beat, b: fight } };
    expect(factsOf(s).map((f) => f.value)).toEqual(['2〜4人', 'あり', '短め']);
  });

  it.each([
    [6, '短め', '短め（6シーン）'],
    [7, 'ふつう', 'ふつう（7シーン）'],
    [10, 'ふつう', 'ふつう（10シーン）'],
    [11, '長め', '長め（11シーン）'],
  ])('%iシーンなら%s。作る人には数も添える', (n, label, counted) => {
    const beats = Object.fromEntries(Array.from({ length: n }, (_, i) => [`b${String(i)}`, beat]));
    expect(factsOf({ ...base, beats })[2]?.value).toBe(label);
    expect(factsOf({ ...base, beats }, true)[2]?.value).toBe(counted);
  });
});

const named = (id: string, more: Partial<Scenario> = {}): Scenario => ({ ...base, id, ...more });

describe('1つだけ遊べる話（#368）', () => {
  it('キャンペーンの話だけを、前の話から順に並べる', () => {
    const all = [
      named('c', { follows: 'b' }),
      named('old', { hidden: true }),
      named('b', { follows: 'a' }),
      named('a'),
    ];
    expect(campaignIn(all).map((s) => tryHash(s.id))).toEqual(['#/try/a', '#/try/b', '#/try/c']);
  });

  it('ほかのキャンペーンの話は、納屋裏の話に混ぜず、あとに並べる（#412）', () => {
    const all = [
      named('y', { campaign: 'city', follows: 'x' }),
      named('x', { campaign: 'city' }),
      named('a'),
    ];
    expect(campaignIn(all).map((s) => s.id)).toEqual(['a']);
    expect(campaignIn(all, 'city').map((s) => s.id)).toEqual(['x', 'y']);
    expect(tryableIn(all).map((s) => s.id)).toEqual(['a', 'x', 'y']);
  });
});
