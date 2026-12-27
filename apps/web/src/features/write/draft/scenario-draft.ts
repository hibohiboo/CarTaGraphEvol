import { changesOf, hasChanges } from '@cartagraph/core/scenario/changes.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { keepOrder } from '@cartagraph/core/scenario/write.ts';
import { scenarioSchema } from '@cartagraph/schema/game/scenario.ts';

/** 直す前（before）も残し、直しているあいだに元のシナリオが変わったら分かるようにする */
export interface ScenarioDraft {
  before: Scenario;
  after: Scenario;
}

/** シナリオの id で引く */
const KEY = 'cartagraph.scenarioDrafts';

function stored(): Record<string, unknown> {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return typeof data === 'object' && data !== null ? { ...data } : {};
  } catch {
    return {};
  }
}

function read(x: unknown): ScenarioDraft | undefined {
  if (typeof x !== 'object' || x === null) return undefined;
  const { before, after } = x as Partial<Record<keyof ScenarioDraft, unknown>>;
  const [b, a] = [scenarioSchema.safeParse(before), scenarioSchema.safeParse(after)];
  return b.success && a.success ? { before: b.data, after: a.data } : undefined;
}

/** PR にするときに元の並びへ戻すので、並びだけの違いは、違いとみない */
const isSame = (now: Scenario, draft: Scenario): boolean =>
  JSON.stringify(keepOrder(now, draft)) === JSON.stringify(now);

/**
 * PR がマージされて、いまのシナリオ（all）と同じになっていれば、直しかけとみない。
 * 残しておくと、そのあと main が変わったときに、また直しかけとして出てくるので、ここで消す
 */
export function loadScenarioDraft(now: Scenario, all: Scenario[]): ScenarioDraft | undefined {
  const draft = read(stored()[now.id]);
  if (!draft) return undefined;
  const merged = all.find((s) => s.id === draft.after.id);
  if (!merged || !isSame(merged, draft.after)) return draft;
  saveScenarioDraft({ before: now, after: now });
  return undefined;
}

export function saveScenarioDraft({ before, after }: ScenarioDraft): void {
  const { [before.id]: _, ...rest } = stored();
  const next = hasChanges(changesOf(before, after))
    ? { ...rest, [before.id]: { before, after } }
    : rest;
  localStorage.setItem(KEY, JSON.stringify(next));
}

/** コピーは新しいファイルになり、元を上書きしないので、元が変わっても構わない */
export const isOutdated = ({ before, after }: ScenarioDraft, now: Scenario): boolean =>
  before.id === after.id && JSON.stringify(before) !== JSON.stringify(now);

export function draftNoteOf(draft: ScenarioDraft | undefined): string | undefined {
  if (!draft) return undefined;
  const { before, after } = draft;
  return before.id === after.id ? '直しかけ' : `直しかけ（コピー「${after.title}」）`;
}
