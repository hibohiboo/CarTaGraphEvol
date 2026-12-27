import { isObject } from '../shape.ts';
import { dealtIn, featuresIn, keepsakesIn } from './dealt.ts';
import type { Beat, Foe, Scenario } from './types.ts';

/**
 * 読み込むとキーの並びが変わるので、そのまま書き出すと、直していないところまで差分になる。
 * 足したキーは、いちばん下だと直したところを探しにくいので、next での1つ前のキーの後ろに入れる（#187）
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

export const withBeat = (s: Scenario, id: string, beat: Beat): Scenario => ({
  ...s,
  beats: { ...s.beats, [id]: beat },
});

export const linesOf = (text: string): string[] =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '');

export const isNewBeatId = (s: Scenario, id: string): boolean =>
  /^[a-z][a-z0-9-]*$/.test(id) && !(id in s.beats);

export function setOptional<T extends object, K extends keyof T>(o: T, key: K, value: T[K]): T {
  const out: T = { ...o, [key]: value };
  if (value === undefined) Reflect.deleteProperty(out, key);
  return out;
}

function nextId(used: Set<string>, prefix: string): string {
  let n = 1;
  while (used.has(`${prefix}-${String(n)}`)) n++;
  return `${prefix}-${String(n)}`;
}

export function newCardId(s: Scenario, beatId: string): string {
  const used = new Set([
    ...Object.values(s.beats).flatMap((b) => b.sceneCards.map((c) => c.card.id)),
    ...dealtIn(s).map((d) => d.card.id),
    ...featuresIn(s).flatMap((f) => (typeof f === 'string' ? [] : [f.id])),
    ...keepsakesIn(s).map((k) => k.id),
  ]);
  return nextId(used, beatId);
}

export const newFoeId = (foes: Foe[]): string => nextId(new Set(foes.map((f) => f.id)), 'foe');

/** JSON で、題のすぐ下に並ぶようにする */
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
