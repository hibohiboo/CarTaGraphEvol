import type { Beat, Scenario } from '../types.ts';
import { keepOrder } from '../write.ts';

export interface Conflicts {
  /** 編集中の内容を優先したシーンの id */
  beats: string[];
  head: boolean;
  /** 消したのに、元のシナリオで変わっていたので残したシーンの id */
  restored: string[];
}

interface Merged<T> {
  value: T;
  conflict: boolean;
}

/** 編集を始めたときの内容（base）と、PR に送った内容（sent） */
interface Known<T> {
  base: T;
  sent: T[];
}

/** 読み込んだり編集したりで並びだけ変わったものは、同じとみる */
export const isSameContent = (a: unknown, b: unknown): boolean =>
  JSON.stringify(keepOrder(b, a)) === JSON.stringify(b);

export function headOf(s: Scenario): Omit<Scenario, 'beats'> {
  const { beats: _, ...head } = s;
  return head;
}

/** コピーは before が別のシナリオなので、最初に送った内容を、編集を始めたときとみなす */
export const baseOf = (d: {
  before: Scenario;
  after: Scenario;
  sent: Scenario[];
}): Scenario | undefined => (d.before.id === d.after.id ? d.before : d.sent[0]);

const mapKnown = <T, U>({ base, sent }: Known<T>, f: (x: T) => U): Known<U> => ({
  base: f(base),
  sent: sent.map(f),
});

function mergeValue<T>({ base, sent }: Known<T>, mine: T, now: T): Merged<T> {
  if (isSameContent(mine, now)) return { value: now, conflict: false };
  if ([base, ...sent].some((x) => isSameContent(x, now))) return { value: mine, conflict: false };
  // 送った内容と同じというだけでは now を採らない。PR がまだマージされていなければ、編集が黙って消える
  if (isSameContent(base, mine)) return { value: now, conflict: false };
  return { value: mine, conflict: true };
}

function mergeKeys<T extends object>(known: Known<T | undefined>, mine: T, now: T): Merged<T> {
  // 足したキーが JSON のいちばん下へ回らないように、並びは mine に合わせる（#431）
  const value: T = { ...mine, ...now, ...mine };
  let conflict = false;
  for (const k in value) {
    const merged = mergeValue<T[typeof k] | undefined>(
      mapKnown(known, (x) => x?.[k]),
      mine[k],
      now[k],
    );
    conflict ||= merged.conflict;
    if (merged.value === undefined) Reflect.deleteProperty(value, k);
    else value[k] = merged.value;
  }
  return { value, conflict };
}

const mergeBeat = (
  known: Known<Beat | undefined>,
  mine: Beat | undefined,
  now: Beat | undefined,
): Merged<Beat | undefined> =>
  mine && now ? mergeKeys(known, mine, now) : mergeValue(known, mine, now);

/**
 * 編集した所だけを、いまのシナリオ（now）に当て直す。同じ所が now でも変わっていれば、conflicts で知らせる。
 * 送った内容（sent）が無いと、自分の PR のマージを、ほかの人の変更と取り違える（#263）
 */
export function rebaseScenario(
  known: Known<Scenario>,
  mine: Scenario,
  now: Scenario,
): { scenario: Scenario; conflicts: Conflicts } {
  const head = mergeKeys(mapKnown(known, headOf), headOf(mine), headOf(now));
  const beats: Record<string, Beat> = {};
  const conflicts: Conflicts = { beats: [], head: head.conflict, restored: [] };
  for (const id of new Set([...Object.keys(now.beats), ...Object.keys(mine.beats)])) {
    const { value, conflict } = mergeBeat(
      mapKnown(known, (s) => s.beats[id]),
      mine.beats[id],
      now.beats[id],
    );
    // 消したシーンをほかの人が直していたら、書いたものが失われないように、残すほうを取る
    const kept = value ?? (conflict ? now.beats[id] : undefined);
    if (kept) beats[id] = kept;
    if (conflict) conflicts[value ? 'beats' : 'restored'].push(id);
  }
  return { scenario: { ...head.value, beats }, conflicts };
}

export const hasConflicts = (c: Conflicts): boolean =>
  c.head || c.beats.length + c.restored.length > 0;
