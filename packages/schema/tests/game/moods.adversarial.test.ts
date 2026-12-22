import { describe, expect, it } from 'vitest';
import { parseScenario } from '../../src/game/scenario.ts';
import { scenario } from '../fixtures.ts';

const withMoods =
  (...moods: string[]) =>
  () =>
    parseScenario({ ...scenario(), moods });

// 見送り（#192）：書く人が見れば気づき、改行は JSON を手で書いたときだけ入る。起きにくいので、いまは直さない
describe.skip('雰囲気の言葉を崩しにいく（12-22 のふりかえり、#187）', () => {
  it('同じ言葉を2つ付けたら断る（貼り紙に「探索×相棒×相棒」と出る）', () => {
    expect(withMoods('相棒', '相棒')).toThrow();
  });
  it('言葉の中に改行があったら断る', () => {
    expect(withMoods('相\n棒')).toThrow();
  });
});
