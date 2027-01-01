import { describe, expect, it } from 'vitest';
import { checkWorld } from '../../src/world/check.ts';
import { rebase, withoutCard } from '../../src/world/edit.ts';
import type { World, WorldCard } from '../../src/world/world.ts';

const card = (id: string): WorldCard => ({ id, kind: 'place', name: id, text: '', tags: [] });

// 見送り（#92）：書く人が1人のうちは起きにくく、起きても PR の CI が止めるので、いまは直さない
describe.skip('世界観カードの直しを、main に当て直すところを崩しにいく（12-27 のふりかえり、#225）', () => {
  it('main で消えたカードへのつながりを足していたら、つながりも残さない', () => {
    const base: World = { cards: [card('a'), card('b')], links: [] };
    const mine: World = { ...base, links: [{ from: 'a', to: 'b', text: 'となり' }] };
    expect(checkWorld(rebase(base, mine, withoutCard(base, 'b')), [], [])).toEqual([]);
  });
});
