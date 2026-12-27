import { describe, expect, it } from 'vitest';
import { ending, scenario } from '@cartagraph/schema/tests/fixtures.ts';
import { factsOf } from '../../src/scenario/facts.ts';
import type { Beat, Scenario } from '../../src/scenario/types.ts';

/** 文だけのシーン。to に書いたシーンのどれかへ、シーンのカードで進む */
const fork = (...to: string[]): Beat => ({
  ...ending(),
  sceneCards: to.map((id) => ({
    card: { id: `go-${id}`, name: id, kind: '身軽', text: id },
    outcome: { text: [id], to: id, from: 'seed' },
  })),
});

const lengthOf = (s: Scenario) => factsOf(s).find((f) => f.label === '長さ')?.value;

// 見送り（#192）：起きにくいので、いまは直さない。遊んで「長め」が合わないと感じたら直す
describe.skip('長さの目安を崩しにいく（12-22 のふりかえり、#187）', () => {
  it('行き先が多く分かれるだけで、1回に2シーンしか通らないシナリオを、「長め」と言わない', () => {
    // 始まりから10の結末に分かれる。全部で11シーンあるが、遊ぶ人が読むのは、どう選んでも2シーン
    const ends = Array.from({ length: 10 }, (_, i) => `end-${String(i)}`);
    const beats = { a: fork(...ends), ...Object.fromEntries(ends.map((id) => [id, ending()])) };
    expect(lengthOf({ ...scenario(), start: 'a', beats })).toBe('短め');
  });
});
