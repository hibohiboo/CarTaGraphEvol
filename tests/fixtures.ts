import type { CharacterBook } from '../src/domain/card/types.ts';
import type { Scenario } from '../src/domain/scenario/types.ts';

/** テスト用の小さなキャラクターの元データ */
export const book: CharacterBook = {
  cards: {
    push: { id: 'push', name: '押す', kind: '力', text: '' },
    peek: { id: 'peek', name: 'のぞく', kind: '観察', text: '' },
    talk: { id: 'talk', name: '話す', kind: '話術', text: '' },
  },
  origins: [{ id: 'o', name: '村', text: '', cards: ['push'] }],
  fortes: [{ id: 'f', name: '歌', text: '', cards: ['talk'] }],
  common: ['peek'],
};

export const character = { name: 'リオ', origin: 'o', forte: 'f' };

/** テスト用の小さなシナリオ：a で力を出すか、場面の札で b へ。b は結末 */
export function scenario(): Scenario {
  return {
    id: 't',
    title: 'テスト',
    summary: '',
    start: 'a',
    beats: {
      a: {
        title: 'はじめ',
        text: ['{名前}は{生まれ}の出'],
        sceneCards: [
          {
            card: { id: 'go', name: '進む', kind: '身軽', text: '' },
            outcome: { text: ['進んだ'], to: 'b', from: 'seed' },
          },
        ],
        byCard: { talk: { text: ['話した'], from: 'seed' } },
        byKind: { 力: { text: ['押し通った'], to: 'b', from: 3 } },
        otherwise: { text: ['何も起きない'], from: 'seed' },
      },
      b: { title: 'おわり', text: ['おわり'], sceneCards: [], byCard: {}, byKind: {}, end: true },
    },
  };
}
