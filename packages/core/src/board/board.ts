import type { Scenario } from '../scenario/types.ts';
import { pathsOf, phasesOf, type Phase } from './phase.ts';

/** いちばん狭い画面でも横に送らずに収まる幅（rem） */
export const BOARD = { width: 18, card: { w: 7, h: 9.9 } } as const;
const SIDE_GAP = (BOARD.width - BOARD.card.w * 2) / 3;
const ROW_GAP = 2.2;
const ARROW_ROOM = 0.7;
const ROOT_OFFSET = 0.8;
const BAND_HEAD = 2.3;
const BAND_FOOT = 0.9;
const BAND_GAP = 0.5;

export interface Point {
  x: number;
  y: number;
}
export interface Board {
  height: number;
  bands: { phase: Phase; y: number; h: number }[];
  cards: { id: string; x: number; y: number; row: number }[];
  lines: { from: string; to: string; twoWay: boolean; points: Point[] }[];
}
type Card = Board['cards'][number];
interface Lane {
  top: number;
  bottom: number;
}
interface Path {
  from: Card;
  to: Card;
  twoWay: boolean;
  trunkKey: string;
  rootX: number;
}

const centerOf = (c: Card): number => c.x + BOARD.card.w / 2;
const inPairs = (ids: string[]): string[][] =>
  ids.flatMap((_, i) => (i % 2 === 0 ? [ids.slice(i, i + 2)] : []));

/** 来る線が交わらないように、来る元のカードが右にあるカードは右に置く */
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
    { id: left, x: SIDE_GAP, y, row },
    { id: right, x: SIDE_GAP * 2 + BOARD.card.w, y, row },
  ];
}

function placeCards(s: Scenario) {
  const bands: Board['bands'] = [];
  const cards: Card[] = [];
  const lanes: Lane[] = [];
  let y = 0;
  let row = 0;
  for (const { phase, steps } of phasesOf(s)) {
    const top = y;
    y += BAND_HEAD;
    for (const [i, ids] of steps.flatMap(inPairs).entries()) {
      if (i > 0) y += ROW_GAP;
      // 帯をまたぐ線は、見出しの字に重ならないように、見出しより上で横に引く
      if (i > 0) lanes.push({ top: y - ROW_GAP, bottom: y - ARROW_ROOM });
      else if (row > 0) lanes.push({ top: top - BAND_GAP - BAND_FOOT, bottom: top });
      else lanes.push({ top: y - ARROW_ROOM - 0.3, bottom: y - ARROW_ROOM });
      cards.push(...placeRow(ids, y, row, cards, s));
      y += BOARD.card.h;
      row += 1;
    }
    y += BAND_FOOT;
    bands.push({ phase, y: top, h: y - top });
    y += BAND_GAP;
  }
  lanes.push({ top: y - BAND_GAP - BAND_FOOT, bottom: y - BAND_GAP });
  return { bands, cards, lanes, height: y - BAND_GAP };
}

function joinsOf(s: Scenario, cards: Card[]): Path[] {
  const paths = pathsOf(s);
  const order = cards.map((c) => c.id);
  const joins = cards.flatMap((from) =>
    (paths.get(from.id) ?? []).flatMap((id) => {
      const to = cards.find((c) => c.id === id);
      const twoWay = paths.get(id)?.includes(from.id) ?? false;
      if (!to || (twoWay && order.indexOf(id) < order.indexOf(from.id))) return [];
      return [
        { from, to, twoWay, trunkKey: `${from.id} ${String(twoWay)}`, rootX: centerOf(from) },
      ];
    }),
  );
  // 行って戻れる線と行くだけの線が、同じ根元に重ならないように離す
  return joins.map((p) =>
    joins.some((q) => q.from === p.from && q.twoWay !== p.twoWay)
      ? { ...p, rootX: p.rootX + (p.twoWay ? -ROOT_OFFSET : ROOT_OFFSET) }
      : p,
  );
}

const isNextRow = ({ from, to }: Path): boolean => to.row === from.row + 1;

function trunksOf(paths: Path[]): Map<string, number> {
  const trunks = new Map<string, number>();
  const used: { left: boolean; n: number; top: number; bottom: number }[] = [];
  for (const { from, trunkKey: key } of paths.filter((p) => !isNextRow(p))) {
    if (trunks.has(key)) continue;
    const rows = paths.filter((p) => p.trunkKey === key && !isNextRow(p)).map((p) => p.to.row);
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
    const inset = SIDE_GAP - 0.3 - n * 0.24;
    trunks.set(key, left ? inset : BOARD.width - inset);
  }
  return trunks;
}

function linesOf(paths: Path[], lanes: Lane[]): Board['lines'] {
  const trunks = trunksOf(paths);
  /** 束どうしが重ならないように、すぐ上のカードから出る線を上に、よそから回ってくる線を下にする */
  const users = lanes.map((_, n) => [
    ...new Set([
      ...paths.flatMap((p) => (p.from.row + 1 === n ? [p.trunkKey] : [])),
      ...paths.flatMap((p) => (p.to.row === n ? [p.trunkKey] : [])),
    ]),
  ]);
  const levelOf = (n: number, key: string): number => {
    const { top, bottom } = lanes[n] ?? { top: 0, bottom: 0 };
    const list = users[n] ?? [];
    return top + ((bottom - top) * (list.indexOf(key) + 1)) / (list.length + 1);
  };
  return paths.map((path) => {
    const { from, to, twoWay, trunkKey: key, rootX: x1 } = path;
    const x2 = centerOf(to);
    const [y1, y2] = [levelOf(from.row + 1, key), levelOf(to.row, key)];
    const trunk = trunks.get(key) ?? 0;
    const around = isNextRow(path)
      ? []
      : [
          { x: trunk, y: y1 },
          { x: trunk, y: y2 },
        ];
    return {
      from: from.id,
      to: to.id,
      twoWay,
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

export function boardOf(s: Scenario): Board {
  const { bands, cards, lanes, height } = placeCards(s);
  return { height, bands, cards, lines: linesOf(joinsOf(s, cards), lanes) };
}
