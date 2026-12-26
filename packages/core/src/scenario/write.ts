import { isObject } from '../shape.ts';
import { dealtIn, featuresIn, keepsakesIn } from './dealt.ts';
import type { Beat, Foe, Scenario } from './types.ts';

/**
 * アプリの「書く」（#168）で、シナリオを部品のフォームで直すための小道具。
 * 直したシナリオは、シナリオの JSON 全体を書き換えて PR にする（文だけを直すのは edit.ts の #29）。
 */

/**
 * 直したもの（next）を、元の JSON（raw）のキーの並びにそろえる。
 * 読み込むとキーの並びが変わることがあるので、そのまま書き出すと、直していないところまで差分になる。
 * raw にあって next に無いキーは消し、next にだけあるキーは、next での1つ前のキーの後ろに入れる
 * （いちばん下に付くと、直したところを探しにくい。#187）
 */
export function keepOrder(raw: unknown, next: unknown): unknown {
  if (Array.isArray(raw) && Array.isArray(next)) {
    return next.map((v: unknown, i) => keepOrder(raw[i], v));
  }
  if (!isObject(raw) || !isObject(next)) return next;
  const keys = Object.keys(raw).filter((k) => k in next);
  Object.keys(next).forEach((k, i, all) => {
    if (!keys.includes(k)) keys.splice(keys.indexOf(all[i - 1] ?? '') + 1, 0, k);
  });
  const out: Record<string, unknown> = {};
  for (const k of keys) out[k] = k in raw ? keepOrder(raw[k], next[k]) : next[k];
  return out;
}

/** 場面を差し替える（無ければ足す）。結末にしたら、クライマックスの印は消す（#237）。元のシナリオは変えない */
export function withBeat(s: Scenario, id: string, beat: Beat): Scenario {
  const next = { ...s, beats: { ...s.beats, [id]: beat } };
  return beat.end && s.climax === id ? withClimax(next, undefined) : next;
}

/** 書く欄の文を、段落の並びにする：1行が1段落。空の行は捨てる */
export const linesOf = (text: string): string[] =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '');

/** 新しく足す場面の id として使えるか：英小文字・数字・ハイフンで、まだ無いもの */
export const isNewBeatId = (s: Scenario, id: string): boolean =>
  /^[a-z][a-z0-9-]*$/.test(id) && !(id in s.beats);

/** 書いていない項目は、キーごと消す（JSON に undefined を残さない） */
export function setOptional<T extends object, K extends keyof T>(o: T, key: K, value: T[K]): T {
  const out: T = { ...o, [key]: value };
  if (value === undefined) Reflect.deleteProperty(out, key);
  return out;
}

/** 前置き（prefix）と番号で、まだ使っていない id */
function nextId(used: Set<string>, prefix: string): string {
  let n = 1;
  while (used.has(`${prefix}-${String(n)}`)) n++;
  return `${prefix}-${String(n)}`;
}

/**
 * 場面の札・配る札・手に入れる札の新しい id：場面の id と番号で、まだ使っていないもの。
 * 配る札・手に入れる札・シナリオだけの特徴の id とも重ねない（#168）
 */
export function newCardId(s: Scenario, beatId: string): string {
  const used = new Set([
    ...Object.values(s.beats).flatMap((b) => b.sceneCards.map((c) => c.card.id)),
    ...dealtIn(s).map((d) => d.card.id),
    ...featuresIn(s).flatMap((f) => (typeof f === 'string' ? [] : [f.id])),
    ...keepsakesIn(s).map((k) => k.id),
  ]);
  return nextId(used, beatId);
}

/** 敵の新しい id：その戦闘の敵と重ならない「foe-番号」（#168） */
export const newFoeId = (foes: Foe[]): string => nextId(new Set(foes.map((f) => f.id)), 'foe');

/** 場面の種別・目的・終わり条件（#237）を書く。空なら消す。JSON で題のすぐ下に並ぶようにする */
export function withNote(beat: Beat, note: Partial<Pick<Beat, 'type' | 'aim' | 'until'>>): Beat {
  const { title, type, aim, until, ...rest } = { ...beat, ...note };
  return {
    title,
    ...(type ? { type } : {}),
    ...(aim ? { aim } : {}),
    ...(until ? { until } : {}),
    ...rest,
  };
}

/** クライマックスの場面（#237）を選ぶ。undefined なら、選んでいない形に戻す。JSON で始まり（start）のすぐ下に並ぶようにする */
export function withClimax(s: Scenario, climax: string | undefined): Scenario {
  const { beats, climax: _, ...rest } = s;
  return { ...rest, ...(climax === undefined ? {} : { climax }), beats };
}
