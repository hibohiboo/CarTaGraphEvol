import { isObject } from '../shape.ts';
import type { Beat, Scenario } from './types.ts';

/**
 * アプリの「書く」（#168）で、シナリオを部品のフォームで直すための小道具。
 * 直したシナリオは、シナリオの JSON 全体を書き換えて PR にする（文だけを直すのは edit.ts の #29）。
 */

/**
 * 直したもの（next）を、元の JSON（raw）のキーの並びにそろえる。
 * 読み込むとキーの並びが変わることがあるので、そのまま書き出すと、直していないところまで差分になる。
 * raw にあって next に無いキーは消し、next にだけあるキーは後ろに足す
 */
export function keepOrder(raw: unknown, next: unknown): unknown {
  if (Array.isArray(raw) && Array.isArray(next)) {
    return next.map((v: unknown, i) => keepOrder(raw[i], v));
  }
  if (!isObject(raw) || !isObject(next)) return next;
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(raw)) {
    if (k in next) out[k] = keepOrder(raw[k], next[k]);
  }
  for (const k of Object.keys(next)) {
    if (!(k in out)) out[k] = next[k];
  }
  return out;
}

/** 直した場面の id：足した場面と、中身の変わった場面。消した場面は書いていない */
export const changedBeats = (before: Scenario, after: Scenario): string[] =>
  Object.keys(after.beats).filter(
    (id) => JSON.stringify(before.beats[id]) !== JSON.stringify(after.beats[id]),
  );

/** 場面を差し替える（無ければ足す）。元のシナリオは変えない */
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

/** 新しく足す場面の id として使えるか：英小文字・数字・ハイフンで、まだ無いもの */
export const isNewBeatId = (s: Scenario, id: string): boolean =>
  /^[a-z][a-z0-9-]*$/.test(id) && !(id in s.beats);

/** 書いた PR の題と本文 */
export function draftScenarioPr(title: string, changed: string[]): { title: string; body: string } {
  return {
    title: `「${title}」を直す（アプリの「書く」から）`,
    body: [
      'アプリの「書く」から作った PR（#168）。',
      '',
      '直した場面：',
      ...changed.map((id) => `- \`${id}\``),
    ].join('\n'),
  };
}

/** 書いていない項目は、キーごと消す（JSON に undefined を残さない） */
export function setOptional<T extends object, K extends keyof T>(o: T, key: K, value: T[K]): T {
  const out: T = { ...o, [key]: value };
  if (value === undefined) Reflect.deleteProperty(out, key);
  return out;
}

/** 場面の札の新しい id：場面の id と番号で、まだ使っていないもの */
export function newCardId(s: Scenario, beatId: string): string {
  const used = new Set(Object.values(s.beats).flatMap((b) => b.sceneCards.map((c) => c.card.id)));
  let n = 1;
  while (used.has(`${beatId}-${String(n)}`)) n++;
  return `${beatId}-${String(n)}`;
}
