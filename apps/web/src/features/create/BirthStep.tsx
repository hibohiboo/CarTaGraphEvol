import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { HandItem } from '../../components/hand/hand.tsx';
import { HandScroll } from '../../components/hand/HandScroll.tsx';
import './create.css';

/** 判定も分野もまだ分からない人が選ぶので、＋1 のことは書かず、冒険者証で見せる（#287） */
const handOfBirths = (book: CharacterBook): HandItem[] =>
  book.births.map(({ id, name, text }) => ({
    type: 'card',
    group: 'このシーンの行動',
    card: { id, name, text, kind: '話術' },
    label: '生まれ',
    mark: '家',
  }));

const LEAVE = 'leave';

const leaveCard = (text: string): HandItem => ({
  type: 'card',
  card: { id: LEAVE, name: 'やめる', text, kind: '話術' },
  label: 'もどる',
  mark: '戻',
});

export function BirthStep({
  book,
  title = '納屋裏の冒険者ギルド',
  ask,
  leave = '受付ごっこをやめて、もどる。',
  onDone,
  onCancel,
}: {
  book: CharacterBook;
  title?: string;
  ask: string;
  leave?: string;
  onDone: (birth: string) => void;
  onCancel: () => void;
}) {
  return (
    <div className="full-page">
      <section>
        <h1>{title}</h1>
        <p className="lead">{ask}</p>
      </section>
      <div className="hand-dock birth-hand">
        <HandScroll
          wide
          items={[...handOfBirths(book), leaveCard(leave)]}
          onPlay={(it) => {
            if (it.type !== 'card') return;
            if (it.card.id === LEAVE) onCancel();
            else onDone(it.card.id);
          }}
        />
      </div>
    </div>
  );
}
