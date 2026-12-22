import { factsOf } from '../../src/scenario/facts.ts';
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
  mood: 'て',
  start: 'a',
  beats: { a: beat },
};

describe('貼り紙に並べるシナリオの情報（#187）', () => {
  it('人数を書かず、戦闘の無いシナリオは、1人・なし・場面の数', () => {
    expect(factsOf(base)).toEqual([
      { label: '人数', value: '1人' },
      { label: '戦闘', value: 'なし' },
      { label: '場面数', value: '1' },
    ]);
  });

  it('戦闘のある場面が1つでもあれば「あり」。人数は幅で書く', () => {
    const s = { ...base, party: { min: 2, max: 4 }, beats: { a: beat, b: fight } };
    expect(factsOf(s).map((f) => f.value)).toEqual(['2〜4人', 'あり', '2']);
  });
});
