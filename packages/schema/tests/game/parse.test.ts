import { describe, expect, it } from 'vitest';
import { parseCharacterBook } from '../../src/game/card.ts';
import { parseScenario } from '../../src/game/scenario.ts';
import { book, scenario } from '../fixtures.ts';

/** この雰囲気の言葉を付けたシナリオを読む */
const withMood = (mood: string) => () => parseScenario({ ...scenario(), mood });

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
  it('雰囲気は、空白だけでない6文字まで（#187）', () => {
    expect(withMood('ほのぼの旅路')).not.toThrow();
    expect(withMood('ほのぼの旅路だ')).toThrow();
    expect(withMood('')).toThrow();
    expect(withMood('　')).toThrow();
  });
});
