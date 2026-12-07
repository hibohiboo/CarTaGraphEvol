import { describe, expect, it } from 'vitest';
import { parseCharacterBook } from '../src/domain/card/parse.ts';
import { parseScenario } from '../src/domain/scenario/parse.ts';
import { book, scenario } from './fixtures.ts';

describe('データの読み込み', () => {
  it('形が合っていれば、そのまま読める', () => {
    const raw: unknown = JSON.parse(JSON.stringify(scenario()));
    expect(parseScenario(raw)).toEqual(scenario());
    expect(parseCharacterBook(JSON.parse(JSON.stringify(book)))).toEqual(book);
  });
  it('出どころの形が違えば、どこが違うかを添えて止まる', () => {
    const s = scenario();
    const raw = {
      ...s,
      beats: {
        ...s.beats,
        a: { ...s.beats.a, byCard: { talk: { text: [''], from: undefined } } },
      },
    };
    expect(() => parseScenario(raw)).toThrow("シナリオ.beats.a.byCard.talk.from は 'seed' か");
  });
  it('「それ以外」の応えは置かない（#40）', () => {
    const s = scenario();
    const raw = {
      ...s,
      beats: { ...s.beats, a: { ...s.beats.a, otherwise: { text: [''], from: 'seed' } } },
    };
    expect(() => parseScenario(raw)).toThrow('シナリオ.beats.a.otherwise は使わない');
  });
  it('系統に無いものは止まる', () => {
    const raw = {
      ...book,
      cards: { ...book.cards, push: { id: 'push', name: '押す', kind: '魔法', text: '' } },
    };
    expect(() => parseCharacterBook(raw)).toThrow(
      'キャラクター.cards.push.kind は 力・身軽・知恵・話術・観察 のどれか',
    );
  });
});
