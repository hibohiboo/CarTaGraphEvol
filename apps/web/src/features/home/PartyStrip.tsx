import { jobOf } from '@cartagraph/core/card/character.ts';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { Portrait } from '../../components/face/Portrait.tsx';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import type { Roster } from '../../lib/roster.ts';

/** いまのパーティーの顔ぶれ（#183）。小さな札に顔（#193）と名前と職業だけを書いて横一列に並べ、押すとその人の冒険者証へ（#195） */
export function PartyStrip({
  book,
  roster,
  onWho,
}: {
  book: CharacterBook;
  roster: Roster;
  onWho: (i: number) => void;
}) {
  return (
    <div className="hand tall party-strip">
      {roster.party.map((i, at) => {
        const ch = roster.list[i];
        if (!ch) return null;
        return (
          <ChoiceCard
            key={`${String(i)}-${ch.name}`}
            top={at === 0 ? 'リーダー' : `${String(at + 1)}人目`}
            picture={<Portrait face={ch.face} />}
            name={ch.name}
            text={jobOf(book, ch).name}
            onChoose={() => {
              onWho(i);
            }}
          />
        );
      })}
    </div>
  );
}
