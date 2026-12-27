import type { World } from './world.ts';

/** 図：カードの位置と、図の高さ（rem） */
export interface Layout {
  spots: Map<string, Spot>;
  height: number;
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

/** いちばん狭い画面での、図の横幅と、カードの大きさ・ことばの1字の幅・左右の余白（rem） */
const WIDTH = 11;
const CARD = { x: 6.2, y: 4.4 };
const LETTER = 0.7;
const PAD = 0.4;
/** つながりのことばの高さ */
const WORD = 1.4;
/** 矢印の大きさ */
const TIP = 0.8;

/**
 * カードどうしが重ならず、つながりのことばがカードに隠れないように、縦にずらす（rem）。
 * linked は、つながっているカードの組（「小さいほうの番号:大きいほうの番号」）。
 * ことばを書き直しているあいだに図が動かないように、ことばの長さは見ない
 */
function part(spots: Spot[], linked: Set<string>): Spot[] {
  const at = spots.map((p) => ({ ...p }));
  for (let step = 0; step < STEPS; step += 1) {
    for (const [i, a] of at.entries()) {
      for (const [j, b] of at.entries()) {
        if (j <= i) continue;
        const near = linked.has(`${String(i)}:${String(j)}`);
        const short = CARD.y + (near ? WORD + TIP : 0) - Math.abs(a.y - b.y);
        if (short <= 0 || (!near && Math.abs(a.x - b.x) >= CARD.x)) continue;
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

interface Box extends Spot {
  w: number;
  h: number;
}

/** 重なっている広さ */
const overlap = (a: Box, b: Box): number =>
  Math.max(0, (a.w + b.w) / 2 - Math.abs(a.x - b.x)) *
  Math.max(0, (a.h + b.h) / 2 - Math.abs(a.y - b.y));

/** つながりのことばを置くところ。t は線のどこか（0 が from、1 が to）、side は左右のずれ（ことばの幅に対する割合） */
export interface Word {
  t: number;
  side: number;
}
/** まん中に近い順に試す。短い線でも先に矢印が入るように、少し手前から始める。ずらしても、ことばは線に触れている */
const placesOf = (tries: number[], sides: number[]): Word[] =>
  sides.flatMap((side) => tries.map((t) => ({ t, side })));
const PLACES = placesOf(
  [0.45, 0.5, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.25, 0.75, 0.2, 0.8],
  [0, 0.45, -0.45],
);
/** 選んだカードのことばは、もっと細かく試す */
const MORE = [
  ...PLACES,
  ...placesOf(
    [0.5, 0.42, 0.58, 0.38, 0.62, 0.32, 0.68, 0.28, 0.72, 0.22, 0.78, 0.15, 0.85, 0.1, 0.9],
    [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45],
  ),
];

/** 点 p から、線 a–b までの近さ */
function distance(p: Spot, [a, b]: Line): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / Math.max(dx * dx + dy * dy, 1e-6);
  const near = between(a, b, Math.min(1, Math.max(0, t)));
  return Math.hypot(p.x - near.x, p.y - near.y);
}
type Line = readonly [Spot, Spot];

/** 図の左右の外。カードの半分だけはみ出してよいので、その外を壁にして、ことばが画面の端で切れないようにする */
const WALLS: Box[] = [-1, 1].map((way) => ({
  x: WIDTH / 2 + way * (WIDTH / 2 + CARD.x / 2 + WIDTH),
  y: 0,
  w: WIDTH * 2,
  h: 1e6,
}));

/** これより広く重なると読みにくい（rem の2乗） */
const HIDDEN = 0.1;

/** 図の中の線と、ことばや矢印を隠すもの（カードと、図の外の壁）を、rem で測る */
function measure({ links }: World, { spots, height }: Layout) {
  const rem = (id: string): Spot => {
    const { x, y } = spots.get(id) ?? { x: 0, y: 0 };
    return { x: x * WIDTH, y: y * height };
  };
  const fixed: Box[] = [
    ...WALLS,
    ...[...spots.keys()].map((id) => ({ ...rem(id), w: CARD.x, h: CARD.y })),
  ];
  const lines = links.map((l): Line => [rem(l.from), rem(l.to)]);
  /** i 本目のことばの枠 */
  const boxOf = (i: number, { t, side }: Word): Box => {
    const [a, b] = lines[i] ?? [NOWHERE, NOWHERE];
    const { x, y } = between(a, b, t);
    const w = (links[i]?.text.length ?? 0) * LETTER + PAD;
    return { x: x + side * w, y, w, h: WORD };
  };
  /** i 本目の線が、両端ではないカード（ids のどれか）の下を通る */
  const isUnder = (i: number, ids: string[]): boolean => {
    const l = links[i];
    const line = lines[i];
    if (!l || !line) return false;
    return ids.some((id) => {
      if (id === l.from || id === l.to) return false;
      // 角をかすめるだけなら、線が続いていると見て分かる
      const card = { ...rem(id), w: CARD.x * 0.7, h: CARD.y * 0.7 };
      return STOPS.some((t) => overlap({ ...between(...line, t), w: 0.1, h: 0.1 }, card) > 0);
    });
  };
  return { fixed, lines, boxOf, isUnder };
}
/** 線の上を、端から端まで見ていくところ */
const STOPS = Array.from({ length: 41 }, (_, k) => k / 40);
const NOWHERE: Spot = { x: 0, y: 0 };

const hiddenBy = (box: Box, taken: Box[]): number =>
  taken.reduce((sum, o) => sum + overlap(o, box), 0);

/**
 * つながりのことばを、線のどこに置くか。links と同じ並び（#236）。
 * カードが増えると、すべては置ききれない。カードやほかのことばに重なるものや、別の線のことばに見えるもの、
 * 線がほかのカードの下を通っていて、そのカードとのつながりに見えるものは出さず（undefined）、
 * そのカードを選んだとき（picked）に、もっと細かく探して出す。それでも置けなければ、「くわしく」の窓で読む。
 * 選んでも、出ていたことばは動かさない。選んだカードのことばに重なるものだけ、引っこめる
 */
export function wordsOf(world: World, layout: Layout, picked?: string): (Word | undefined)[] {
  const { links } = world;
  const { fixed, lines, boxOf, isUnder } = measure(world, layout);
  /** 自分の線より、ほかの線（among）に近い */
  const astray = (i: number, box: Box, among: number[]): boolean => {
    const [own] = lines.slice(i, i + 1);
    const mine = own ? distance(box, own) : 0;
    return (
      mine > 0 &&
      among.some((j) => {
        const other = lines[j];
        return j !== i && other !== undefined && distance(box, other) < mine - 1e-6;
      })
    );
  };
  const place = (i: number, places: Word[], taken: Box[], among: number[]): Word | undefined =>
    places.find((at) => {
      const box = boxOf(i, at);
      return hiddenBy(box, [...fixed, ...taken]) <= HIDDEN && !astray(i, box, among);
    });
  const taken: Box[] = [];
  const words = new Map<number, Word>();
  const put = (i: number, places: Word[], boxes: Box[], among: number[]) => {
    const at = place(i, places, boxes, among);
    if (!at) return;
    words.set(i, at);
    boxes.push(boxOf(i, at));
  };
  const order = orderOf(world);
  const ids = world.cards.map((c) => c.id);
  for (const i of order) if (!isUnder(i, ids)) put(i, PLACES, taken, order);
  if (picked !== undefined) {
    const mine = order.filter((i) => links[i]?.from === picked || links[i]?.to === picked);
    const front = mine.flatMap((i) => {
      const at = words.get(i);
      return at ? [boxOf(i, at)] : [];
    });
    // つながっていないカードと線は薄くなるので、つながっているものだけを見分けられればよい
    const near = mine.flatMap((i) => [links[i]?.from ?? '', links[i]?.to ?? '']);
    for (const i of mine) if (!words.has(i) && !isUnder(i, near)) put(i, MORE, front, mine);
    for (const [i, at] of words) {
      if (!mine.includes(i) && hiddenBy(boxOf(i, at), front) > HIDDEN) words.delete(i);
    }
  }
  return links.map((_, i) => words.get(i));
}

/** つながりを見る順。直したつながりが並びの後ろへ移っても（rebase）図が変わらないように、両端のカードで決める */
const orderOf = ({ cards, links }: World): number[] =>
  cards.flatMap((from) =>
    cards.flatMap((to) =>
      links.flatMap((l, i) => (l.from === from.id && l.to === to.id ? [i] : [])),
    ),
  );

/** 矢印の先を置いてみるところ */
const TIPS = [
  0.72, 0.69, 0.75, 0.66, 0.63, 0.78, 0.6, 0.81, 0.42, 0.39, 0.36, 0.33, 0.84, 0.57, 0.3, 0.87,
  0.54, 0.27, 0.51, 0.9, 0.48, 0.45, 0.24, 0.2,
];

/** 向きの矢印の先を、線のどこに置くか。links と同じ並び。カードにもことばにも、いちばん隠れないところ */
export function tipsOf(world: World, layout: Layout, words: (Word | undefined)[]): number[] {
  const { fixed, lines, boxOf } = measure(world, layout);
  const taken = [...fixed, ...words.flatMap((at, i) => (at ? [boxOf(i, at)] : []))];
  return lines.map(([a, b]) => {
    // 矢印は、先（t）の手前に伸びる
    const back = TIP / 2 / Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1);
    const sizes = TIPS.map((t) => ({
      t,
      size: hiddenBy({ ...between(a, b, t - back), w: TIP, h: TIP }, taken),
    }));
    return sizes.reduce((p, q) => (q.size < p.size - 1e-6 ? q : p)).t;
  });
}

/**
 * 世界観カードを図に置く：カードどうしは離し、つながっているカードは近づける（力学モデル）。
 * 乱数は使わないので、同じカードとつながりなら、いつも同じ図になる
 */
export function layoutOf(world: World): Layout {
  const { cards, links } = world;
  const n = cards.length;
  const at = new Map(cards.map((c, i) => [c.id, i]));
  const pairs = orderOf(world).flatMap((i) => {
    const [a, b] = [at.get(links[i]?.from ?? ''), at.get(links[i]?.to ?? '')];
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
  const linked = new Set(
    links.map((l) => {
      const [a, b] = [at.get(l.from) ?? 0, at.get(l.to) ?? 0];
      return `${String(Math.min(a, b))}:${String(Math.max(a, b))}`;
    }),
  );
  const start = xs.map((x, i) => ({ x: x * WIDTH, y: (ys[i] ?? 0) * n * CARD.y * 0.85 }));
  const placed = part(start, linked);
  const tall = placed.map((p) => p.y);
  const fit = spread(tall);
  return {
    spots: new Map(cards.map((c, i) => [c.id, { x: xs[i] ?? 0.5, y: fit[i] ?? 0.5 }])),
    height: n > 1 ? Math.max(...tall) - Math.min(...tall) : CARD.y,
  };
}
