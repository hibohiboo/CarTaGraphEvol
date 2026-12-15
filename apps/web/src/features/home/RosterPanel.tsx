import { jobOf, traitOf } from '@cartagraph/core/card/character.ts';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import type { Roster } from '../../lib/roster.ts';

/** 冒険者の名簿（#132）：いま使っていない冒険者から選んで替えるか、新しく登録する */
export function RosterPanel({
  book,
  roster,
  onPick,
  onAdd,
}: {
  book: CharacterBook;
  roster: Roster;
  onPick: (i: number) => void;
  onAdd: () => void;
}) {
  return (
    <div className="hand roster">
      {roster.list.map((ch, i) =>
        i === roster.current ? null : (
          <ChoiceCard
            // 名前は同じでもよいので、名簿の中の位置も添えて見分ける
            key={`${String(i)}-${ch.name}`}
            top="冒険者"
            name={ch.name}
            text={`${traitOf(book.origins, ch.origin).name}生まれの${jobOf(book, ch).name}`}
            onChoose={() => {
              onPick(i);
            }}
          />
        ),
      )}
      <ChoiceCard
        top="受付"
        name="新しく登録する"
        text="新しい登録用紙をもらう。いまの冒険者は名簿に残る。"
        onChoose={onAdd}
      />
    </div>
  );
}
