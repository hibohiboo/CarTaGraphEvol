import type { World } from './world.ts';

/** height は rem */
export interface Layout {
  spots: Map<string, Spot>;
  height: number;
}

/** 横も縦も 0〜1 */
export interface Spot {
  x: number;
  y: number;
}

const STEPS = 300;
/** カードが増えると、300回では押し離しきれない（#412） */
const PUSHES = 1000;

/** スマホで見るので、縦長に広げる */
const TALL = 1.6;

function normalize(values: number[]): number[] {
  const min = Math.min(...values);
  const size = Math.max(...values) - min;
  return values.map((v) => (size < 1e-6 ? 0.5 : (v - min) / size));
}

/** いちばん狭い画面での大きさ（rem） */
const WIDTH = 11;
const CARD = { x: 6.2, y: 4.4 };
const LETTER = 0.7;
const PAD = 0.4;
const WORD_HEIGHT = 1.4;
const TIP_SIZE = 0.8;

/**
 * ことばを書き直しているあいだに図が動かないように、ことばの長さは見ない。
 * linked は「小さいほうの番号:大きいほうの番号」の集まり
 */
function pushApart(spots: Spot[], linked: Set<string>): Spot[] {
  const at = spots.map((p) => ({ ...p }));
  for (let step = 0; step < PUSHES; step += 1) {
    for (const [i, a] of at.entries()) {
      for (const [j, b] of at.entries()) {
        if (j <= i) continue;
        const near = linked.has(`${String(i)}:${String(j)}`);
        const short = CARD.y + (near ? WORD_HEIGHT + TIP_SIZE : 0) - Math.abs(a.y - b.y);
        if (short <= 0 || (!near && Math.abs(a.x - b.x) >= CARD.x)) continue;
        const push = ((a.y <= b.y ? 1 : -1) * short) / 2;
        a.y -= push;
        b.y += push;
      }
    }
  }
  return at;
}

export const between = (a: Spot, b: Spot, t: number): Spot => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

interface Box extends Spot {
  w: number;
  h: number;
}

const overlapArea = (a: Box, b: Box): number =>
  Math.max(0, (a.w + b.w) / 2 - Math.abs(a.x - b.x)) *
  Math.max(0, (a.h + b.h) / 2 - Math.abs(a.y - b.y));

/** t は線のどこか（0 が from、1 が to）、side は左右のずれ（ことばの幅に対する割合） */
export interface Word {
  t: number;
  side: number;
}
/** 短い線でも先に矢印が入るように、まん中より少し手前から試す */
const placesOf = (tries: number[], sides: number[]): Word[] =>
  sides.flatMap((side) => tries.map((t) => ({ t, side })));
const PLACES = placesOf(
  [0.45, 0.5, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.25, 0.75, 0.2, 0.8],
  [0, 0.45, -0.45],
);
const FINER_PLACES = [
  ...PLACES,
  ...placesOf(
    [0.5, 0.42, 0.58, 0.38, 0.62, 0.32, 0.68, 0.28, 0.72, 0.22, 0.78, 0.15, 0.85, 0.1, 0.9],
    [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45],
  ),
];

function distanceToLine(p: Spot, [a, b]: Line): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / Math.max(dx * dx + dy * dy, 1e-6);
  const near = between(a, b, Math.min(1, Math.max(0, t)));
  return Math.hypot(p.x - near.x, p.y - near.y);
}
type Line = readonly [Spot, Spot];

/** ことばが画面の端で切れないように、図の外を壁にする。カードの半分だけは、はみ出してよい */
const WALLS: Box[] = [-1, 1].map((way) => ({
  x: WIDTH / 2 + way * (WIDTH / 2 + CARD.x / 2 + WIDTH),
  y: 0,
  w: WIDTH * 2,
  h: 1e6,
}));

/** これより広く重なると読みにくい（rem の2乗） */
const HIDDEN = 0.1;

function measureInRem({ links }: World, { spots, height }: Layout) {
  const rem = (id: string): Spot => {
    const { x, y } = spots.get(id) ?? { x: 0, y: 0 };
    return { x: x * WIDTH, y: y * height };
  };
  const fixed: Box[] = [
    ...WALLS,
    ...[...spots.keys()].map((id) => ({ ...rem(id), w: CARD.x, h: CARD.y })),
  ];
  const lines = links.map((l): Line => [rem(l.from), rem(l.to)]);
  const wordBox = (i: number, { t, side }: Word): Box => {
    const [a, b] = lines[i] ?? [NOWHERE, NOWHERE];
    const { x, y } = between(a, b, t);
    const w = (links[i]?.text.length ?? 0) * LETTER + PAD;
    return { x: x + side * w, y, w, h: WORD_HEIGHT };
  };
  const passesUnderCard = (i: number, ids: string[]): boolean => {
    const l = links[i];
    const line = lines[i];
    if (!l || !line) return false;
    return ids.some((id) => {
      if (id === l.from || id === l.to) return false;
      // 角をかすめるだけなら、線が続いていると見て分かる
      const card = { ...rem(id), w: CARD.x * 0.7, h: CARD.y * 0.7 };
      return STOPS.some((t) => overlapArea({ ...between(...line, t), w: 0.1, h: 0.1 }, card) > 0);
    });
  };
  return { fixed, lines, wordBox, passesUnderCard };
}
const STOPS = Array.from({ length: 41 }, (_, k) => k / 40);
const NOWHERE: Spot = { x: 0, y: 0 };

const hiddenBy = (box: Box, taken: Box[]): number =>
  taken.reduce((sum, o) => sum + overlapArea(o, box), 0);

/**
 * カードが増えると、すべては置ききれない。読み違えそうなことばは出さず（undefined）、
 * そのカードを選んだとき（picked）に細かく探して出す。選んでも、出ていたことばは動かさない（#236）
 */
export function wordsOf(world: World, layout: Layout, picked?: string): (Word | undefined)[] {
  const { links } = world;
  const { fixed, lines, wordBox, passesUnderCard } = measureInRem(world, layout);
  const isNearerToOtherLine = (i: number, box: Box, among: number[]): boolean => {
    const [own] = lines.slice(i, i + 1);
    const mine = own ? distanceToLine(box, own) : 0;
    return (
      mine > 0 &&
      among.some((j) => {
        const other = lines[j];
        return j !== i && other !== undefined && distanceToLine(box, other) < mine - 1e-6;
      })
    );
  };
  const place = (i: number, places: Word[], taken: Box[], among: number[]): Word | undefined =>
    places.find((at) => {
      const box = wordBox(i, at);
      return hiddenBy(box, [...fixed, ...taken]) <= HIDDEN && !isNearerToOtherLine(i, box, among);
    });
  const taken: Box[] = [];
  const words = new Map<number, Word>();
  const put = (i: number, places: Word[], boxes: Box[], among: number[]) => {
    const at = place(i, places, boxes, among);
    if (!at) return;
    words.set(i, at);
    boxes.push(wordBox(i, at));
  };
  const order = orderOf(world);
  const ids = world.cards.map((c) => c.id);
  for (const i of order) if (!passesUnderCard(i, ids)) put(i, PLACES, taken, order);
  if (picked !== undefined) {
    const mine = order.filter((i) => links[i]?.from === picked || links[i]?.to === picked);
    const front = mine.flatMap((i) => {
      const at = words.get(i);
      return at ? [wordBox(i, at)] : [];
    });
    // つながっていないカードと線は薄くなるので、つながっているものだけを見分けられればよい
    const near = mine.flatMap((i) => [links[i]?.from ?? '', links[i]?.to ?? '']);
    for (const i of mine)
      if (!words.has(i) && !passesUnderCard(i, near)) put(i, FINER_PLACES, front, mine);
    for (const [i, at] of words) {
      if (!mine.includes(i) && hiddenBy(wordBox(i, at), front) > HIDDEN) words.delete(i);
    }
  }
  return links.map((_, i) => words.get(i));
}

/** 直したつながりが並びの後ろへ移っても（rebase）、図が変わらないようにする */
const orderOf = ({ cards, links }: World): number[] =>
  cards.flatMap((from) =>
    cards.flatMap((to) =>
      links.flatMap((l, i) => (l.from === from.id && l.to === to.id ? [i] : [])),
    ),
  );

const TIP_PLACES = [
  0.72, 0.69, 0.75, 0.66, 0.63, 0.78, 0.6, 0.81, 0.42, 0.39, 0.36, 0.33, 0.84, 0.57, 0.3, 0.87,
  0.54, 0.27, 0.51, 0.9, 0.48, 0.45, 0.24, 0.2,
];

export function tipsOf(world: World, layout: Layout, words: (Word | undefined)[]): number[] {
  const { fixed, lines, wordBox } = measureInRem(world, layout);
  const taken = [...fixed, ...words.flatMap((at, i) => (at ? [wordBox(i, at)] : []))];
  return lines.map(([a, b]) => {
    // 矢印は、先（t）の手前に伸びる
    const back = TIP_SIZE / 2 / Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1);
    const sizes = TIP_PLACES.map((t) => ({
      t,
      size: hiddenBy({ ...between(a, b, t - back), w: TIP_SIZE, h: TIP_SIZE }, taken),
    }));
    return sizes.reduce((p, q) => (q.size < p.size - 1e-6 ? q : p)).t;
  });
}

/** 乱数は使わない。同じカードとつながりなら、いつも同じ図にする */
export function layoutOf(world: World): Layout {
  const { cards, links } = world;
  const n = cards.length;
  const at = new Map(cards.map((c, i) => [c.id, i]));
  const pairs = orderOf(world).flatMap((i) => {
    const [a, b] = [at.get(links[i]?.from ?? ''), at.get(links[i]?.to ?? '')];
    return a === undefined || b === undefined ? [] : [[a, b] as const];
  });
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
  const xs = normalize(spots.map((p) => p.x));
  const ys = normalize(spots.map((p) => p.y));
  const linked = new Set(
    links.map((l) => {
      const [a, b] = [at.get(l.from) ?? 0, at.get(l.to) ?? 0];
      return `${String(Math.min(a, b))}:${String(Math.max(a, b))}`;
    }),
  );
  const start = xs.map((x, i) => ({ x: x * WIDTH, y: (ys[i] ?? 0) * n * CARD.y * 0.85 }));
  const placed = pushApart(start, linked);
  const tall = placed.map((p) => p.y);
  const fit = normalize(tall);
  return {
    spots: new Map(cards.map((c, i) => [c.id, { x: xs[i] ?? 0.5, y: fit[i] ?? 0.5 }])),
    height: n > 1 ? Math.max(...tall) - Math.min(...tall) : CARD.y,
  };
}
