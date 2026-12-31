import type { Card, Character } from '../card/types.ts';
import type { Offer } from '../card/features.ts';
import type { Keeping } from '../card/keepsakes.ts';
import type { Memory, TrailScene } from '@cartagraph/schema/game/memory.ts';

export interface Ending {
  /** 同じ回の記憶は、カードを選んだあとに書き直す */
  run: string;
  scenario: string;
  beat: string;
  title: string;
  end: string;
  /** 結末カードの経験点 */
  xp?: number;
  trail: TrailScene[];
  members: Character[];
  deadIds: string[];
  offers: Offer[];
  /** 話の中で選んだので、聞かずに加える（#372） */
  grants: Offer[];
  keepings: Keeping[];
  /** 決めた人の分だけ入っている。人の位置で引く */
  kept: Partial<Record<number, Card[]>>;
}

/** まだ決めていないカード（#220）も、この id で結び付ける */
export const memoryId = (run: string, who: string): string => `${run}:${who}`;

export const leftOf = (found: Card[], kept: Card[]): Card[] =>
  found.filter((c) => !kept.some((k) => k.id === c.id));

/** 加えるかをまだ決めていなければ、どちらも空にする（#220） */
export const memoriesOf = (e: Ending, at: string): Memory[] =>
  e.members.flatMap(({ id }, by) => {
    if (!id) return [];
    const kept = e.kept[by];
    const found = e.offers.find((o) => o.by === by)?.cards ?? [];
    const picked = { kept: kept ?? [], left: kept ? leftOf(found, kept) : [] };
    const { title, end, trail } = e;
    return [{ id: memoryId(e.run, id), who: id, at, title, end, trail, ...picked }];
  });

export const newestFirst = (list: Memory[]): Memory[] =>
  list.toSorted((a, b) => b.at.localeCompare(a.at));
