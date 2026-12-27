import { profileOf } from '@cartagraph/core/card/character.ts';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { Portrait } from '../../components/face/Portrait.tsx';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import { canJoin, roleOf, type Roster } from '../../lib/roster.ts';

/**
 * 冒険者の名簿（#132）：宿帳のページに並べる（#183）。
 * カードを押すと、パーティーに入れる・外す（#147）。パーティーが4人なら、控えのカードは押せない。
 * 「新しく登録」のカードは、下の手札に持つ（#195）
 */
export function RosterPanel({
  book,
  roster,
  onToggle,
}: {
  book: CharacterBook;
  roster: Roster;
  onToggle: (i: number) => void;
}) {
  return (
    <div className="hand tall inn-cards roster">
      {roster.list.map((ch, i) => {
        const member = roster.party.includes(i);
        return (
          <ChoiceCard
            // 名前は同じでもよいので、名簿の中の位置も添えて見分ける
            key={`${String(i)}-${ch.name}`}
            top={roleOf(roster, i)}
            picture={<Portrait face={ch.face} />}
            name={ch.name}
            text={profileOf(book, ch)}
            chosen={member}
            onChoose={
              member || canJoin(roster, i)
                ? () => {
                    onToggle(i);
                  }
                : undefined
            }
          />
        );
      })}
    </div>
  );
}
