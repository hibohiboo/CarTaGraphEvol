import { isObject } from '../shape.ts';
import { dealtIn, featuresIn, keepsakesIn } from './dealt.ts';
import type { Beat, Foe, Scenario } from './types.ts';

/**
 * アプリの「シナリオ編集」（#168）で、シナリオを部品のフォームで直すための小道具。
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

/** シーンを差し替える（無ければ足す）。元のシナリオは変えない */
export const withBeat = (s: Scenario, id: string, beat: Beat): Scenario => ({
  ...s,
  beats: { ...s.beats, [id]: beat },
});

/** 書く欄の文を、段落の並びにする：1行が1段落。空の行は捨てる */
export const linesOf = (text: string): string[] =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '');

/** 新しく足すシーンの id として使えるか：英小文字・数字・ハイフンで、まだ無いもの */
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
 * シーンのカード・配るカード・手に入れるカードの新しい id：シーンの id と番号で、まだ使っていないもの。
 * 配るカード・手に入れるカード・シナリオだけの特徴の id とも重ねない（#168）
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

/** シーンの種別・フェイズ・目的・終了条件（#237）を書く。空なら消す。JSON で題のすぐ下に並ぶようにする */
export function withNote(
  beat: Beat,
  note: Partial<Pick<Beat, 'type' | 'phase' | 'aim' | 'until'>>,
): Beat {
  const { title, type, phase, aim, until, ...rest } = { ...beat, ...note };
  return {
    title,
    ...(type ? { type } : {}),
    ...(phase ? { phase } : {}),
    ...(aim ? { aim } : {}),
    ...(until ? { until } : {}),
    ...rest,
  };
}
