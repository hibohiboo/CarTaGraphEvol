import { describe, expect, it } from 'vitest';
import { parseCharacterBook } from '../../src/game/card.ts';
import { parseScenario } from '../../src/game/scenario.ts';
import { book, scenario } from '../fixtures.ts';

const withMoods =
  (...moods: string[]) =>
  () =>
    parseScenario({ ...scenario(), moods });

describe('データの読み込み', () => {
  it('形が合っていれば、そのまま読める', () => {
    const raw: unknown = JSON.parse(JSON.stringify(scenario()));
    expect(parseScenario(raw)).toEqual(scenario());
    expect(parseCharacterBook(JSON.parse(JSON.stringify(book)))).toEqual(book);
  });
  it('カードの種類が前の名前（力・身軽）でも、いまの名前で読める（#277）', () => {
    const before = JSON.stringify(scenario())
      .replaceAll('"力わざ"', '"力"')
      .replaceAll('"身のこなし"', '"身軽"');
    expect(before).toContain('"byKind":{"力":');
    expect(before).toContain('"kind":"身軽"');
    expect(parseScenario(JSON.parse(before))).toEqual(scenario());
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
});

const withOutcome = (outcome: unknown) => {
  const s = scenario();
  return {
    ...s,
    beats: { ...s.beats, a: { ...s.beats.a, byCard: { talk: outcome } } },
  };
};

describe('判定の読み込み（#42）', () => {
  it('失敗の結果に、さらに判定は置けない', () => {
    const inner = {
      text: [''],
      from: 'seed',
      roll: { target: 7, failure: { text: [''], from: 'seed' } },
    };
    const raw = withOutcome({ text: [''], from: 'seed', roll: { target: 7, failure: inner } });
    expect(() => parseScenario(raw)).toThrow();
  });
  it('雰囲気は、空白だけでない6文字までの言葉を3つまで。無くてもよい（#187）', () => {
    expect(() => parseScenario(scenario())).not.toThrow();
    expect(withMoods('ほのぼの旅路', '相棒', '怪談')).not.toThrow();
    expect(withMoods('一', '二', '三', '四')).toThrow();
    expect(withMoods('ほのぼの旅路だ')).toThrow();
    expect(withMoods('')).toThrow();
    expect(withMoods('　')).toThrow();
  });
});
