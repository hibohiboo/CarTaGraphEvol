import type { Scenario } from '../scenario/types.ts';
import { pathsOf, phasesOf, type Phase } from './phase.ts';

/** ボードの寸法（rem）。いちばん狭い画面でも横に送らずに収まる幅に、1段に2枚まで並べる */
export const BOARD = { width: 18, card: { w: 7, h: 9.9 } } as const;
/** カードの左右の空き。線は、ここを通ってカードをよける */
const SIDE = (BOARD.width - BOARD.card.w * 2) / 3;
/** 段と段のあいだ・矢印の先のための空き */
const GAP = 2.2;
const TIP = 0.7;
/** 行って戻れる線と行くだけの線の、根元のずれ */
const ROOT = 0.8;
/** フェイズの帯：見出しの高さ・カードの下の空き・帯と帯のあいだ */
const HEAD = 2.3;
const FOOT = 0.9;
const BETWEEN = 0.5;

export interface Point {
  x: number;
  y: number;
}
export interface Board {
  height: number;
  bands: { phase: Phase; y: number; h: number }[];
  /** カードの左上。row は上から何段目か */
  cards: { id: string; x: number; y: number; row: number }[];
  /** 行き先の線。both なら、行って戻れる */
  lines: { from: string; to: string; both: boolean; points: Point[] }[];
}
type Card = Board['cards'][number];
/** 段と段のあいだの、線を横に引けるところ */
interface Lane {
  top: number;
  bottom: number;
}
interface Path {
  from: Card;
  to: Card;
  both: boolean;
  /** 線の束。同じカードから出る線は、根元を1本にまとめる。行って戻れる線と、行くだけの線は分ける */
  key: string;
  /** カードのどこから出るか */
  x: number;
}

const centerOf = (c: Card): number => c.x + BOARD.card.w / 2;
const inPairs = (ids: string[]): string[][] =>
  ids.flatMap((_, i) => (i % 2 === 0 ? [ids.slice(i, i + 2)] : []));

/** 1段のカードを置く。来る線が交わらないように、来る元のカードが右にあるカードは右に置く */
function placeRow(ids: string[], y: number, row: number, placed: Card[], s: Scenario): Card[] {
  const paths = pathsOf(s);
  const pull = (id: string): number => {
    const from = placed.filter((c) => paths.get(c.id)?.includes(id));
    if (from.length === 0) return BOARD.width / 2;
    return from.reduce((sum, c) => sum + centerOf(c), 0) / from.length;
  };
  const [a, b] = ids;
  if (a === undefined) return [];
  if (b === undefined) return [{ id: a, x: (BOARD.width - BOARD.card.w) / 2, y, row }];
  const [left, right] = pull(a) <= pull(b) ? [a, b] : [b, a];
  return [
    { id: left, x: SIDE, y, row },
    { id: right, x: SIDE * 2 + BOARD.card.w, y, row },
  ];
}

/** 帯とカードを上から置く。lanes[n] は、n 段目のすぐ上の、線を引けるところ */
function placeCards(s: Scenario) {
  const bands: Board['bands'] = [];
  const cards: Card[] = [];
  const lanes: Lane[] = [];
  let y = 0;
  let row = 0;
  for (const { phase, steps } of phasesOf(s)) {
    const top = y;
    y += HEAD;
    for (const [i, ids] of steps.flatMap(inPairs).entries()) {
      if (i > 0) y += GAP;
      // 帯をまたぐ線は、見出しの字に重ならないように、見出しより上で横に引く
      if (i > 0) lanes.push({ top: y - GAP, bottom: y - TIP });
      else if (row > 0) lanes.push({ top: top - BETWEEN - FOOT, bottom: top });
      else lanes.push({ top: y - TIP - 0.3, bottom: y - TIP });
      cards.push(...placeRow(ids, y, row, cards, s));
      y += BOARD.card.h;
      row += 1;
    }
    y += FOOT;
    bands.push({ phase, y: top, h: y - top });
    y += BETWEEN;
  }
  lanes.push({ top: y - BETWEEN - FOOT, bottom: y - BETWEEN });
  return { bands, cards, lanes, height: y - BETWEEN };
}

/** 結ぶカードの組。行って戻れるなら、1本にまとめる */
function joinsOf(s: Scenario, cards: Card[]): Path[] {
  const paths = pathsOf(s);
  const order = cards.map((c) => c.id);
  const joins = cards.flatMap((from) =>
    (paths.get(from.id) ?? []).flatMap((id) => {
      const to = cards.find((c) => c.id === id);
      const both = paths.get(id)?.includes(from.id) ?? false;
      if (!to || (both && order.indexOf(id) < order.indexOf(from.id))) return [];
      return [{ from, to, both, key: `${from.id} ${String(both)}`, x: centerOf(from) }];
    }),
  );
  // 行って戻れる線と行くだけの線が、同じカードから出るときは、根元を左右に離す
  return joins.map((p) =>
    joins.some((q) => q.from === p.from && q.both !== p.both)
      ? { ...p, x: p.x + (p.both ? -ROOT : ROOT) }
      : p,
  );
}

/** すぐ下の段へ行くなら、カードをよけずに下ろせる */
const isNext = ({ from, to }: Path): boolean => to.row === from.row + 1;

/** カードをよける線が、縦に通るところ。線の束ごとに1本にし、左右のうちカードに近く空いているほうを使う */
function trunksOf(paths: Path[]): Map<string, number> {
  const trunks = new Map<string, number>();
  const used: { left: boolean; n: number; top: number; bottom: number }[] = [];
  for (const { from, key } of paths.filter((p) => !isNext(p))) {
    if (trunks.has(key)) continue;
    const rows = paths.filter((p) => p.key === key && !isNext(p)).map((p) => p.to.row);
    const top = Math.min(from.row, ...rows);
    const bottom = Math.max(from.row, ...rows);
    const free = (left: boolean): number => {
      const taken = used.filter((u) => u.left === left && u.top <= bottom && top <= u.bottom);
      let n = 0;
      while (taken.some((u) => u.n === n)) n += 1;
      return n;
    };
    const [l, r] = [free(true), free(false)];
    const left = l === r ? centerOf(from) < BOARD.width / 2 : l < r;
    const n = left ? l : r;
    used.push({ left, n, top, bottom });
    const inset = SIDE - 0.3 - n * 0.24;
    trunks.set(key, left ? inset : BOARD.width - inset);
  }
  return trunks;
}

/** 行き先の線を、カードの下を通らないように、段のあいだと左右の空きだけを通して引く */
function linesOf(paths: Path[], lanes: Lane[]): Board['lines'] {
  const trunks = trunksOf(paths);
  /** n 段目の上を横に通る、線の束の並び。束ごとに高さをずらす。すぐ上のカードから出る線を上にし、よそから回ってくる線と縦に重ねない */
  const users = lanes.map((_, n) => [
    ...new Set([
      ...paths.flatMap((p) => (p.from.row + 1 === n ? [p.key] : [])),
      ...paths.flatMap((p) => (p.to.row === n ? [p.key] : [])),
    ]),
  ]);
  const levelOf = (n: number, key: string): number => {
    const { top, bottom } = lanes[n] ?? { top: 0, bottom: 0 };
    const list = users[n] ?? [];
    return top + ((bottom - top) * (list.indexOf(key) + 1)) / (list.length + 1);
  };
  return paths.map((path) => {
    const { from, to, both, key, x: x1 } = path;
    const x2 = centerOf(to);
    const [y1, y2] = [levelOf(from.row + 1, key), levelOf(to.row, key)];
    const trunk = trunks.get(key) ?? 0;
    const around = isNext(path)
      ? []
      : [
          { x: trunk, y: y1 },
          { x: trunk, y: y2 },
        ];
    return {
      from: from.id,
      to: to.id,
      both,
      points: [
        { x: x1, y: from.y + BOARD.card.h },
        { x: x1, y: y1 },
        ...around,
        { x: x2, y: y2 },
        { x: x2, y: to.y },
      ],
    };
  });
}

/** シナリオを、シーンカードのボードにする（#237）。フェイズごとに、話の順に上から並べ、行き先を線で結ぶ */
export function boardOf(s: Scenario): Board {
  const { bands, cards, lanes, height } = placeCards(s);
  return { height, bands, cards, lines: linesOf(joinsOf(s, cards), lanes) };
}
