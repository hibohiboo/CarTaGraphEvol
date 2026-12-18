import { jobOf, traitOf } from '@cartagraph/core/card/character.ts';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import type { Roster } from '../../lib/roster.ts';

/**
 * 冒険者の名簿（#132）：名簿の冒険者から選んで替えるか、新しく登録する。
 * 冒険者の酒場のシナリオの上に、いつも並べる。いま使っている冒険者には印を付ける（#139）
 */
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
      {roster.list.map((ch, i) => (
        <ChoiceCard
          // 名前は同じでもよいので、名簿の中の位置も添えて見分ける
          key={`${String(i)}-${ch.name}`}
          top="冒険者"
          name={ch.name}
          text={`${traitOf(book.origins, ch.origin).name}生まれの${jobOf(book, ch).name}`}
          note={i === roster.current ? 'いま使っている' : undefined}
          current={i === roster.current}
          onChoose={() => {
            onPick(i);
          }}
        />
      ))}
      <ChoiceCard
        top="受付"
        name="新しく登録する"
        text="新しい登録用紙をもらう。いまの冒険者は名簿に残る。"
        onChoose={onAdd}
      />
    </div>
  );
}
