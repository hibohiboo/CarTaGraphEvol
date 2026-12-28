import { describe, expect, it } from 'vitest';
import worldJson from '../../../../data/world.json';
import { parseWorld, type World } from '@cartagraph/schema/game/world.ts';
import { between, layoutOf, wordsOf, type Word } from '../../src/world/layout.ts';

// カードを足しても図のテストが変わらないように、1話目のカードだけを使う
const FIRST = ['nel', 'toto', 'goose', 'barn-back', 'yard', 'traveler', 'road', 'town'];
const all = parseWorld(worldJson);
const world: World = {
  cards: all.cards.filter((c) => FIRST.includes(c.id)),
  links: all.links.filter((l) => FIRST.includes(l.from) && FIRST.includes(l.to)),
};

function bigWorld(): World {
  const at = (i: number) => world.cards[i]?.id ?? `more-${String(i)}`;
  const more = Array.from({ length: 20 - world.cards.length }, (_, k) => k + world.cards.length);
  return {
    cards: [
      ...world.cards,
      ...more.map((i) => ({ id: at(i), kind: 'info' as const, name: at(i), text: '', tags: [] })),
    ],
    links: [
      ...world.links,
      ...more.flatMap((i) => [
        { from: at(i), to: at(i % 4 === 0 ? i % 7 : i - 1), text: '受付をしている' },
        ...(i % 2 === 1 ? [{ from: at(i), to: at(i - 2 - (i % 3)), text: 'あこがれる' }] : []),
      ]),
    ],
  };
}

/** 320px の画面での寸法（rem） */
function boxesOf(w: World, words: (Word | undefined)[]) {
  const { spots, height } = layoutOf(w);
  return w.links.flatMap((l, i) => {
    const [a, b, word] = [spots.get(l.from), spots.get(l.to), words[i]];
    if (!a || !b || !word) return [];
    const p = between(a, b, word.t);
    const width = l.text.length * 0.7 + 0.4;
    return [{ x: p.x * 11 + word.side * width, y: p.y * height, w: width, h: 1.2 }];
  });
}

describe('つながりの図のことば（#236）', () => {
  const big = bigWorld();
  const layout = layoutOf(big);
  const usual = wordsOf(big, layout);

  const clashesOf = (words: ReturnType<typeof boxesOf>) => {
    const cards = [...layout.spots.values()].map((p) => ({
      x: p.x * 11,
      y: p.y * layout.height,
      w: 6,
      h: 4.2,
    }));
    return words.flatMap((a, i) =>
      [...cards, ...words.slice(i + 1)].filter(
        (b) =>
          (a.w + b.w) / 2 - Math.abs(a.x - b.x) > 0.3 &&
          (a.h + b.h) / 2 - Math.abs(a.y - b.y) > 0.3,
      ),
    );
  };

  it('カードが8枚なら、すべてのことばが出る', () => {
    expect(wordsOf(world, layoutOf(world))).not.toContain(undefined);
  });
  it('カードが20枚でも、出ていることばどうしも、カードとことばも、ほとんど重ならない', () => {
    const words = boxesOf(big, usual);
    expect(clashesOf(words)).toEqual([]);
    // 画面の端でも切れない
    expect(words.filter((b) => b.x - b.w / 2 < -3.2 || b.x + b.w / 2 > 14.2)).toEqual([]);
    expect(words.length).toBeGreaterThan(big.links.length * 0.4);
  });
  it('カードを選ぶと、そのカードのことばが増える。もう出ていたことばは動かず、選んだカードのことばは隠れない', () => {
    for (const { id } of big.cards) {
      const shown = wordsOf(big, layout, id);
      const mine = (i: number) => big.links[i]?.from === id || big.links[i]?.to === id;
      for (const i of big.links.keys()) {
        if (usual[i] && (shown[i] || mine(i))) expect(shown[i]).toEqual(usual[i]);
      }
      const boxes = boxesOf(
        big,
        shown.map((at, i) => (mine(i) ? at : undefined)),
      );
      expect(clashesOf(boxes)).toEqual([]);
    }
  });
  it('線がほかのカードの下を通るとき、そのカードとのつながりに見えることばは出さない', () => {
    const three = world.cards.slice(0, 3);
    const [a, b, c] = three.map((card) => card.id);
    if (!a || !b || !c) throw new Error('カードが足りません');
    const row = { cards: three, links: [{ from: a, to: c, text: '友だち' }] };
    const spots = new Map([a, b, c].map((id, i) => [id, { x: 0.5, y: i / 2 }]));
    expect(wordsOf(row, { spots, height: 30 })).toEqual([undefined]);
    // a を選ぶと、つながりの無い b は薄くなるので、見分けられる
    expect(wordsOf(row, { spots, height: 30 }, a)[0]).toBeDefined();
  });
  it('つながりを直して並びが変わっても、カードは動かない', () => {
    const [first, ...rest] = big.links;
    if (!first) throw new Error('つながりがありません');
    const next = layoutOf({ ...big, links: [...rest, { ...first, text: 'なかよし' }] });
    expect(next).toEqual(layout);
  });
});
