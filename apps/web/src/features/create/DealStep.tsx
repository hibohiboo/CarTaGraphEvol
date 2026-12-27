import { useState } from 'react';
import { cardOf, dealChoices, vitalsLabel } from '@cartagraph/core/card/character.ts';
import type { Character, CharacterBook, Job, Trait } from '@cartagraph/core/card/types.ts';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';

/**
 * 二人目からの登録（#132）：生まれと職業のカードを2枚ずつ配り、生まれ → 職業の順に1枚ずつ選ぶ。
 * 配るカードは、この画面を開いたときに1回だけ決める（選び直しても変わらない）
 */
export function DealStep({
  book,
  name,
  onDone,
}: {
  book: CharacterBook;
  name: string;
  onDone: (ch: Character) => void;
}) {
  const [dealt] = useState(() => dealChoices(book));
  const [origin, setOrigin] = useState<Trait>();
  const what = origin ? '職業' : '生まれ';
  const list: (Trait | Job)[] = origin ? dealt.jobs : dealt.origins;
  const names = (t: Trait | Job) => t.cards.map((id) => cardOf(book, id).name).join('・');
  return (
    <section>
      <h1>冒険者の登録</h1>
      <p className="lead">
        {origin
          ? `${name}は${origin.name}の生まれ。次は職業のカードが2枚。1枚選ぶ。`
          : `受付の台に、生まれのカードが2枚配られた。${name}の生まれを1枚選ぶ。`}
      </p>
      <div className="hand">
        {list.map((t) => (
          <ChoiceCard
            key={t.id}
            top={what}
            name={t.name}
            text={t.text}
            note={`${vitalsLabel(t)}カード：${names(t)}`}
            onChoose={() => {
              if (origin) onDone({ name, origin: origin.id, job: t.id });
              else setOrigin(t);
            }}
          />
        ))}
      </div>
    </section>
  );
}
