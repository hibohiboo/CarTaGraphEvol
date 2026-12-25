import type { World } from './world.ts';

/** 図：札の位置と、図の高さ（rem） */
export interface Layout {
  spots: Map<string, Spot>;
  height: number;
  /** つながりのことばを、線のどこに置くか（0 が from、1 が to）。links と同じ並び */
  words: number[];
}

/** 図の中の位置。横も縦も 0〜1 */
export interface Spot {
  x: number;
  y: number;
}

const STEPS = 300;
/** スマホで見るので、縦長に広げる */
const TALL = 1.6;

/** 並びの端から端までを、0〜1 に直す */
function spread(values: number[]): number[] {
  const min = Math.min(...values);
  const size = Math.max(...values) - min;
  return values.map((v) => (size < 1e-6 ? 0.5 : (v - min) / size));
}

/** いちばん狭い画面での、図の横幅と、札の大きさ・ことばの1字の幅（rem） */
const WIDTH = 11;
const CARD = { x: 6.2, y: 4.4 };
const LETTER = 0.75;
/** つながりのことばを、札と札のあいだに出すための高さ */
const WORD = 1.4;

/**
 * 札どうしが重ならず、つながりのことばが札に隠れないように、縦にずらす（rem）。
 * words は、札の組（「小さいほうの番号:大きいほうの番号」）ごとの、ことばの字数
 */
function part(spots: Spot[], words: Map<string, number>): Spot[] {
  const at = spots.map((p) => ({ ...p }));
  for (let step = 0; step < STEPS; step += 1) {
    for (const [i, a] of at.entries()) {
      for (const [j, b] of at.entries()) {
        if (j <= i) continue;
        const word = words.get(`${String(i)}:${String(j)}`);
        const need = {
          x: CARD.x + (word ?? 0) * LETTER,
          y: CARD.y + (word === undefined ? 0 : WORD),
        };
        const short = need.y - Math.abs(a.y - b.y);
        if (Math.abs(a.x - b.x) >= need.x || short <= 0) continue;
        const push = ((a.y <= b.y ? 1 : -1) * short) / 2;
        a.y -= push;
        b.y += push;
      }
    }
  }
  return at;
}

/** 線の a から b へ、t（0〜1）だけ進んだところ */
export const between = (a: Spot, b: Spot, t: number): Spot => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/** ことばを置いてみるところ。まん中に近い順 */
const TRIES = [0.5, 0.42, 0.58, 0.34, 0.66];

interface Box extends Spot {
  w: number;
  h: number;
}

/** 重なっている広さ */
const overlap = (a: Box, b: Box): number =>
  Math.max(0, (a.w + b.w) / 2 - Math.abs(a.x - b.x)) *
  Math.max(0, (a.h + b.h) / 2 - Math.abs(a.y - b.y));

/** つながりのことばを、札やほかのことばに、いちばん隠れないところに置く（rem） */
function placeWords(cards: Spot[], lines: { a: Spot; b: Spot; letters: number }[]): number[] {
  const taken: Box[] = cards.map((p) => ({ ...p, w: CARD.x, h: CARD.y }));
  return lines.map(({ a, b, letters }) => {
    const boxAt = (t: number): Box => ({ ...between(a, b, t), w: letters * LETTER, h: WORD });
    const hiddenAt = (t: number) => taken.reduce((sum, o) => sum + overlap(o, boxAt(t)), 0);
    const best = TRIES.reduce((p, t) => (hiddenAt(t) < hiddenAt(p) ? t : p));
    taken.push(boxAt(best));
    return best;
  });
}

/**
 * 世界の札を図に置く：札どうしは離し、つながっている札は近づける（力学モデル）。
 * 乱数は使わないので、同じ札とつながりなら、いつも同じ図になる
 */
export function layoutOf({ cards, links }: World): Layout {
  const n = cards.length;
  const at = new Map(cards.map((c, i) => [c.id, i]));
  const pairs = links.flatMap((l) => {
    const [a, b] = [at.get(l.from), at.get(l.to)];
    return a === undefined || b === undefined ? [] : [[a, b] as const];
  });
  // 初めは輪に並べる
  let spots = cards.map((_, i) => ({
    x: Math.cos((2 * Math.PI * i) / n),
    y: Math.sin((2 * Math.PI * i) / n) * TALL,
  }));
  const gap = 2 / Math.sqrt(Math.max(n, 1));
  for (let step = 0; step < STEPS; step += 1) {
    const reach = 0.2 * (1 - step / STEPS);
    const now = spots;
    spots = now.map((p, i) => {
      const force = { x: 0, y: 0 };
      const pull = (q: Spot, power: (d: number) => number) => {
        const [dx, dy] = [p.x - q.x, p.y - q.y];
        const d = Math.max(Math.hypot(dx, dy), 0.01);
        force.x += (dx / d) * power(d);
        force.y += (dy / d) * power(d);
      };
      for (const [j, q] of now.entries()) if (j !== i) pull(q, (d) => (gap * gap) / d);
      for (const [a, b] of pairs) {
        const other = a === i ? now[b] : b === i ? now[a] : undefined;
        if (other) pull(other, (d) => (-d * d) / gap);
      }
      const size = Math.max(Math.hypot(force.x, force.y), 0.01);
      const move = Math.min(size, reach) / size;
      return { x: p.x + force.x * move, y: p.y + force.y * move };
    });
  }
  const xs = spread(spots.map((p) => p.x));
  const ys = spread(spots.map((p) => p.y));
  const words = new Map(
    links.map((l) => {
      const [a, b] = [at.get(l.from) ?? 0, at.get(l.to) ?? 0];
      return [`${String(Math.min(a, b))}:${String(Math.max(a, b))}`, l.text.length] as const;
    }),
  );
  const start = xs.map((x, i) => ({ x: x * WIDTH, y: (ys[i] ?? 0) * n * CARD.y * 0.85 }));
  const placed = part(start, words);
  const tall = placed.map((p) => p.y);
  const fit = spread(tall);
  return {
    spots: new Map(cards.map((c, i) => [c.id, { x: xs[i] ?? 0.5, y: fit[i] ?? 0.5 }])),
    height: n > 1 ? Math.max(...tall) - Math.min(...tall) : CARD.y,
    words: placeWords(
      placed,
      links.map((l) => {
        const [a, b] = [placed[at.get(l.from) ?? 0], placed[at.get(l.to) ?? 0]];
        const none = { x: 0, y: 0 };
        return { a: a ?? none, b: b ?? none, letters: l.text.length };
      }),
    ),
  };
}
