import type { Card, Face, Finds } from '@cartagraph/core/card/types.ts';
import { pickSkill, toggleSkill } from '@cartagraph/core/card/growth.ts';
import { changeAt, decideFinds, withFace, type Roster } from '@cartagraph/core/roster/roster.ts';
import { book } from '../data.ts';
import { noteKept } from '../../lib/memory-store.ts';

/** 冒険者証でできること */
export const peopleOf = (roster: Roster, keep: (r: Roster) => void) => ({
  onFace: (i: number, face: Face) => {
    keep(withFace(roster, i, face));
  },
  onPick: (i: number, id: string) => {
    keep(changeAt(roster, i, (ch) => pickSkill(book, ch, id)));
  },
  onSwap: (i: number, id: string) => {
    keep(changeAt(roster, i, (ch) => toggleSkill(book, ch, id)));
  },
  onDecide: async (who: string, { id, cards }: Finds, picked: Card[]) => {
    keep(decideFinds(roster, who, cards, picked));
    // 書き足せなくても、カードはデッキに入っているので、知らせない
    await noteKept(id, cards, picked).catch(() => undefined);
  },
});
