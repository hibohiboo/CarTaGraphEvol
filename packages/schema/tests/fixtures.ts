import type { CharacterBook } from '../src/game/card.ts';
import type { Beat, Scenario } from '../src/game/scenario.ts';

/** テスト用の小さなキャラクターの元データ */
export const book: CharacterBook = {
  cards: {
    push: { id: 'push', name: '押す', kind: '力', text: '' },
    peek: { id: 'peek', name: 'のぞく', kind: '観察', text: '' },
    talk: { id: 'talk', name: '話す', kind: '話術', text: '' },
  },
  acts: {
    hit: { id: 'hit', name: '殴る', kind: '力', text: '', count: 3, damage: 2 },
    fire: { id: 'fire', name: '火の矢', kind: '知恵', text: '', count: 3, damage: 4, mp: 1 },
    storm: {
      id: 'storm',
      name: '炎の渦',
      kind: '知恵',
      text: '',
      count: 5,
      damage: 3,
      mp: 2,
      all: true,
      sure: true,
    },
    smash: { id: 'smash', name: '渾身の一撃', kind: '力', text: '', count: 4, damage: 5, hp: 1 },
  },
  origins: [{ id: 'o', name: '村', text: '', cards: ['push'] }],
  jobs: [
    { id: 'f', name: '剣士', text: '', hp: 3, mp: 0, speed: 6, acts: ['hit'], cards: ['talk'] },
  ],
  child: {
    origin: { id: 'field', name: '農村', text: '', cards: [] },
    job: {
      id: 'child',
      name: '子供',
      text: '',
      hp: 2,
      mp: 0,
      speed: 5,
      acts: ['hit'],
      cards: ['push'],
    },
  },
  common: ['peek'],
  names: ['リオ', 'テラス'],
};

/** book のカードを id で取り出す。無ければ投げる */
export function card(id: string): CharacterBook['cards'][string] {
  const c = book.cards[id];
  if (!c) throw new Error(id);
  return c;
}

export const character = { name: 'リオ', origin: 'o', job: 'f' };

/** シーン。結果も文も無い形から、ほしい所だけを書く */
export const beat = (b: Partial<Beat> & Pick<Beat, 'title'>): Beat => ({
  text: [],
  sceneCards: [],
  byCard: {},
  byKind: {},
  ...b,
});

/** 結末のシーン（文は無い） */
export const ending = (): Beat => beat({ title: 'おわり', end: true });

/** テスト用の小さなシナリオ：a で力を出すか、シーンのカードで b へ。b は結末 */
export function scenario(): Scenario {
  return {
    id: 't',
    title: 'テスト',
    summary: '',
    kind: 'exam',
    start: 'a',
    beats: {
      a: {
        title: 'はじめ',
        text: ['{名前}は{生まれ}の出'],
        situation: ['はじめのシーン'],
        sceneCards: [
          {
            card: { id: 'go', name: '進む', kind: '身軽', text: '' },
            outcome: { text: ['進んだ'], to: 'b', from: 'seed' },
          },
        ],
        byCard: { talk: { text: ['話した'], from: 'seed' } },
        byKind: { 力: { text: ['押し通った'], to: 'b', from: 3 } },
      },
      b: { title: 'おわり', text: ['おわり'], sceneCards: [], byCard: {}, byKind: {}, end: true },
    },
  };
}
