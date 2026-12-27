import { isWorldChanged, rebase, worldChangesOf } from '@cartagraph/core/world/edit.ts';
import { worldSchema, type World } from '@cartagraph/schema/game/world.ts';

/** 直しかけの世界観カード（#225）。この端末のブラウザにだけ置く。直す前（before）も残し、どこを直したかが分かるようにする */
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

/** 直しかけがあれば、いまの世界観カード（now）に当て直して返す。PR がマージされて同じになっていれば、now のまま */
export function loadWorldDraft(now: World): World {
  const draft = stored();
  return draft ? rebase(draft.before, draft.after, now) : now;
}

/** 直しかけを残す。直したところが無ければ消す */
export function saveWorldDraft(before: World, after: World): void {
  if (isWorldChanged(worldChangesOf(before, after))) {
    localStorage.setItem(KEY, JSON.stringify({ before, after }));
  } else {
    localStorage.removeItem(KEY);
  }
}
