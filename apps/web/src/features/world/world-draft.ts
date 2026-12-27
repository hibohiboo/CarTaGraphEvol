import { isWorldChanged, rebase, worldChangesOf } from '@cartagraph/core/world/edit.ts';
import { worldSchema, type World } from '@cartagraph/schema/game/world.ts';

/** 直す前（before）も残し、どこを直したかが分かるようにする */
const KEY = 'cartagraph.worldDraft';

function stored(): { before: World; after: World } | undefined {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (typeof data !== 'object' || data === null) return undefined;
    const { before, after } = data as Partial<Record<'before' | 'after', unknown>>;
    const [b, a] = [worldSchema.safeParse(before), worldSchema.safeParse(after)];
    return b.success && a.success ? { before: b.data, after: a.data } : undefined;
  } catch {
    return undefined;
  }
}

/** PR がマージされて同じになっていれば、now のまま返す */
export function loadWorldDraft(now: World): World {
  const draft = stored();
  return draft ? rebase(draft.before, draft.after, now) : now;
}

export function saveWorldDraft(before: World, after: World): void {
  if (isWorldChanged(worldChangesOf(before, after))) {
    localStorage.setItem(KEY, JSON.stringify({ before, after }));
  } else {
    localStorage.removeItem(KEY);
  }
}
