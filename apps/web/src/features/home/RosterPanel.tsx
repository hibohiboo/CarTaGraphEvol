import { profileOf } from '@cartagraph/core/card/character.ts';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { Portrait } from '../../components/face/Portrait.tsx';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import { canJoin, type Roster } from '../../lib/roster.ts';

/** パーティーでの役目の印（#147）：先頭がリーダー、ほかはパーティー、入っていなければ控え */
const roleOf = (r: Roster, i: number): string => {
  const at = r.party.indexOf(i);
  if (at === 0) return 'リーダー';
  return at > 0 ? 'パーティー' : '控え';
};

/**
 * 冒険者の名簿（#132）：宿帳のページに並べる（#183）。
 * 札を押すと、パーティーに入れる・外す（#147）。パーティーが4人なら、控えの札は押せない。
 * 最後の札は「新しく登録する」
 */
export function RosterPanel({
  book,
  roster,
  onToggle,
  onAdd,
}: {
  book: CharacterBook;
  roster: Roster;
  onToggle: (i: number) => void;
  onAdd: () => void;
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
      <ChoiceCard
        top="受付"
        name="新しく登録する"
        text="登録用紙をもらう。空きがあれば、パーティーに入る。"
        onChoose={onAdd}
      />
    </div>
  );
}
