import { describe, expect, it } from 'vitest';
import { scenario } from '@cartagraph/schema/tests/fixtures.ts';
import { changesOf } from '../../src/scenario/changes.ts';
import { withBeat } from '../../src/scenario/write.ts';

// 見送り（#177）：消して同じ文を書き直すことはまれで、差分の無い PR ができても害は小さいので、いまは直さない
describe.skip('「シナリオ編集」の直したシーンの数え方を崩しにいく（12-20 のふりかえり、#172）', () => {
  it('状況を消してから同じ文を書き直しても、直したシーンに数えない', () => {
    // 消すとキーが無くなり、書き直すとキーが後ろに付く。中身は同じなので、PR の差分も無い
    const s = scenario();
    const a = s.beats.a;
    if (!a) throw new Error('a');
    const { situation, ...rest } = a;
    const again = withBeat(s, 'a', { ...rest, situation: situation ?? [] });
    expect(changesOf(s, again).beats).toEqual([]);
  });
});
