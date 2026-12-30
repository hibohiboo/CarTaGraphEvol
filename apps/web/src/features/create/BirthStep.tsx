import type { Card, CharacterBook } from '@cartagraph/core/card/types.ts';
import { CreateStep } from './CreateStep.tsx';

/** 判定もタグもまだ分からない人が選ぶので、タグは出さず、冒険者証で見せる（#287） */
const cardsOf = (book: CharacterBook): Card[] =>
  book.births.map(({ id, name, text }) => ({ id, name, text, kind: '話術' }));

export function BirthStep({
  book,
  title = '納屋裏の冒険者ギルド',
  ask,
  leave,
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
    <CreateStep
      title={title}
      text={[ask]}
      cards={cardsOf(book)}
      feature="born"
      leave={leave}
      onPut={onDone}
      onCancel={onCancel}
    />
  );
}
