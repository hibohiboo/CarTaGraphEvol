import { profileOf } from '@cartagraph/core/card/character.ts';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import type { Roster } from '../../lib/roster.ts';
import { goInn } from './useInnPage.ts';

/** いまのパーティーの顔ぶれ（#183）。小さな札を横一列に並べ、押すと宿帳へ */
export function PartyStrip({ book, roster }: { book: CharacterBook; roster: Roster }) {
  return (
    <div className="hand tall party-strip">
      {roster.party.map((i, at) => {
        const ch = roster.list[i];
        if (!ch) return null;
        return (
          <ChoiceCard
            key={`${String(i)}-${ch.name}`}
            top={at === 0 ? 'リーダー' : `${String(at + 1)}人目`}
            name={ch.name}
            text={profileOf(book, ch)}
            onChoose={() => {
              goInn('ledger');
            }}
          />
        );
      })}
    </div>
  );
}
