import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { HandItem } from '../../components/hand/hand.tsx';
import { HandScroll } from '../../components/hand/HandScroll.tsx';
import './create.css';

/** 判定も分野もまだ分からない人が選ぶので、＋1 のことは書かず、冒険者証で見せる（#287） */
const handOfBirths = (book: CharacterBook): HandItem[] =>
  book.births.map(({ id, name, text }) => ({
    type: 'card',
    card: { id, name, text, kind: '話術' },
    label: '生まれ',
    mark: '家',
  }));

export function BirthStep({
  book,
  ask,
  onDone,
  onCancel,
}: {
  book: CharacterBook;
  ask: string;
  onDone: (birth: string) => void;
  onCancel: () => void;
}) {
  return (
    <div className="full-page">
      <section>
        <h1>納屋裏の冒険者ギルド</h1>
        <p className="lead">{ask}</p>
      </section>
      <button type="button" className="secondary create-cancel" onClick={onCancel}>
        やめる
      </button>
      <div className="hand-dock birth-hand">
        <HandScroll
          items={handOfBirths(book)}
          onPlay={(it) => {
            if (it.type === 'card') onDone(it.card.id);
          }}
        />
      </div>
    </div>
  );
}
