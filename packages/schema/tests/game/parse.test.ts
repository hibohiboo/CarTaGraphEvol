import { describe, expect, it } from 'vitest';
import { parseCharacterBook } from '../../src/game/card.ts';
import { parseScenario } from '../../src/game/scenario.ts';
import { book, scenario } from '../fixtures.ts';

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
    expect(() => parseScenario(raw)).toThrow("シナリオ.beats.a.byCard.talk.from：'seed' か");
  });
  it('「それ以外」の応えは置かない（#40）', () => {
    const s = scenario();
    const raw = {
      ...s,
      beats: { ...s.beats, a: { ...s.beats.a, otherwise: { text: [''], from: 'seed' } } },
    };
    expect(() => parseScenario(raw)).toThrow('シナリオ.beats.a：認識されていないキー: "otherwise"');
  });
  it('系統に無いものは止まる', () => {
    const raw = {
      ...book,
      cards: { ...book.cards, push: { id: 'push', name: '押す', kind: '魔法', text: '' } },
    };
    expect(() => parseCharacterBook(raw)).toThrow(
      'キャラクター.cards.push.kind：力・身軽・知恵・話術・観察 のどれか',
    );
  });
});

const withOutcome = (outcome: unknown) => {
  const s = scenario();
  return {
    ...s,
    beats: { ...s.beats, a: { ...s.beats.a, byCard: { talk: outcome } } },
  };
};

describe('判定・配られた札の読み込み（#42）', () => {
  it('判定の目標は 2〜12', () => {
    const raw = withOutcome({
      text: [''],
      from: 'seed',
      roll: { target: 13, failure: { text: [''], from: 'seed' } },
    });
    expect(() => parseScenario(raw)).toThrow('roll.target');
  });
  it('失敗の応えに、さらに判定は置けない', () => {
    const inner = {
      text: [''],
      from: 'seed',
      roll: { target: 7, failure: { text: [''], from: 'seed' } },
    };
    const raw = withOutcome({ text: [''], from: 'seed', roll: { target: 7, failure: inner } });
    expect(() => parseScenario(raw)).toThrow();
  });
  it('配られる札のまとまりは、仲間か持ち物', () => {
    const s = scenario();
    const raw = {
      ...s,
      beats: {
        ...s.beats,
        a: {
          ...s.beats.a,
          deal: [{ group: '武器', card: { id: 'x', name: 'x', kind: '力', text: '' } }],
        },
      },
    };
    expect(() => parseScenario(raw)).toThrow('deal[0].group：仲間・持ち物 のどれか');
  });
});
