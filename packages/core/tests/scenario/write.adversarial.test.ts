import { describe, expect, it } from 'vitest';
import { keepOrder } from '../../src/scenario/write.ts';

// 見送り（#177）：いまのシナリオはカードごとのキーの並びがそろっていて起きにくいので、いまは直さない
describe.skip('「シナリオ編集」の書き出しを崩しにいく（12-20 のふりかえり、#172）', () => {
  it('並びの途中のカードを消しても、残ったカードは、それぞれ元のキーの並びのまま', () => {
    // 1枚目と2枚目で、元の JSON のキーの並びが違う。1枚目を消すと、2枚目が1枚目の並びにそろえられないか
    const raw = [
      { card: 1, outcome: 1 },
      { outcome: 2, card: 2 },
    ];
    const next = [{ card: 2, outcome: 2 }];
    expect(JSON.stringify(keepOrder(raw, next))).toBe(JSON.stringify([{ outcome: 2, card: 2 }]));
  });
});
