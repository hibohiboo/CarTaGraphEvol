import { changesOf, hasChanges } from '@cartagraph/core/scenario/changes.ts';
import {
  baseOf,
  headOf,
  isSameContent,
  rebaseScenario,
  type Conflicts,
} from '@cartagraph/core/scenario/draft/rebase.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { scenarioDraftSchema, type ScenarioDraft } from '@cartagraph/schema/game/scenario-draft.ts';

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

const read = (x: unknown): ScenarioDraft | undefined => scenarioDraftSchema.safeParse(x).data;

function put(id: string, draft: ScenarioDraft | undefined): void {
  const { [id]: _, ...rest } = stored();
  localStorage.setItem(KEY, JSON.stringify(draft ? { ...rest, [id]: draft } : rest));
}

export const newDraft = (now: Scenario): ScenarioDraft => ({
  before: now,
  after: now,
  sent: [],
  conflicts: { beats: [], head: false, restored: [] },
});

export const loadScenarioDraft = (id: string): ScenarioDraft | undefined => read(stored()[id]);

export function saveScenarioDraft(before: Scenario, after: Scenario): void {
  const draft = loadScenarioDraft(before.id) ?? newDraft(before);
  put(before.id, hasChanges(changesOf(before, after)) ? { ...draft, before, after } : undefined);
}

export const discardScenarioDraft = (id: string): void => {
  put(id, undefined);
};

export function addSent(id: string, scenario: Scenario): void {
  const draft = loadScenarioDraft(id);
  if (draft) put(id, { ...draft, sent: [...draft.sent, scenario] });
}

/** 自分の PR がマージされて重なりが片付いた所は、前の知らせを残さない */
function carriedOver({ conflicts, sent }: ScenarioDraft, now: Scenario): Conflicts {
  const isOpen = (id: string) => !sent.some((s) => isSameContent(s.beats[id], now.beats[id]));
  return {
    beats: conflicts.beats.filter(isOpen),
    restored: conflicts.restored.filter(isOpen),
    head: conflicts.head && !sent.some((s) => isSameContent(headOf(s), headOf(now))),
  };
}

function settled(draft: ScenarioDraft, now: Scenario): ScenarioDraft | undefined {
  const { before, after, sent } = draft;
  const base = baseOf(draft) ?? before;
  const { scenario, conflicts } = rebaseScenario({ base, sent }, after, now);
  if (!hasChanges(changesOf(now, scenario))) return undefined;
  const old = carriedOver(draft, now);
  return {
    before: now,
    after: scenario,
    sent,
    conflicts: {
      beats: [...new Set([...old.beats, ...conflicts.beats])],
      restored: [...new Set([...old.restored, ...conflicts.restored])],
      head: old.head || conflicts.head,
    },
  };
}

/** 編集中の内容を、いまのシナリオに当て直す。PR がマージされて同じになったものは消える */
export function settleDrafts(all: Scenario[]): void {
  for (const id of Object.keys(stored())) {
    const draft = loadScenarioDraft(id);
    const now = all.find((s) => s.id === draft?.after.id);
    if (!draft || !now) continue;
    const next = settled(draft, now);
    // 送った覚えの無いコピーと同じ id なら、別の人のシナリオなので、混ぜない
    if (next && now.id !== id && draft.sent.length === 0) continue;
    put(id, undefined);
    if (next) put(now.id, next);
  }
}

export function draftNoteOf(draft: ScenarioDraft | undefined): string | undefined {
  if (!draft) return undefined;
  const { before, after } = draft;
  return before.id === after.id ? '編集中' : `編集中（コピー「${after.title}」）`;
}

const sceneNames = (s: Scenario, ids: string[]): string[] =>
  ids.map((id) => `シーン「${s.beats[id]?.title ?? id}」`);

/** いまのシナリオと同じに戻した所や、もう一度消したシーンは、知らせない */
export function conflictNotesOf({ before, after, conflicts }: ScenarioDraft): string[] {
  const { beats, head, gm } = changesOf(before, after);
  const mine = [
    ...(conflicts.head && head ? ['依頼の説明'] : []),
    ...(conflicts.head && gm ? ['GM向け'] : []),
    ...sceneNames(
      after,
      conflicts.beats.filter((id) => beats.includes(id)),
    ),
  ];
  const restored = sceneNames(
    after,
    conflicts.restored.filter((id) => id in after.beats),
  );
  return [
    ...(mine.length > 0
      ? [
          `${mine.join('・')}は、編集しているあいだに元のシナリオでも変わっています。PR にすると、編集中の内容を優先します`,
        ]
      : []),
    ...(restored.length > 0
      ? [`${restored.join('・')}は、元のシナリオで変わっていたので、消さずに残しています`]
      : []),
  ];
}
