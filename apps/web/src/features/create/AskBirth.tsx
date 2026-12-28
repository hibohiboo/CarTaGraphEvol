import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { BirthStep } from './BirthStep.tsx';

/** 生まれを選べるようになる前（#270）に始めた子供に聞く */
export function AskBirth({
  book,
  name,
  onDone,
  onCancel,
}: {
  book: CharacterBook;
  name: string;
  onDone: (birth: string) => void;
  onCancel: () => void;
}) {
  return (
    <div className="full-page">
      <section>
        <h1>納屋裏の冒険者ギルド</h1>
        <BirthStep
          book={book}
          ask={`ネル：「${name}さんの冒険者証に、おうちを書くのを忘れていました。おうちは、どこですか？」`}
          onDone={onDone}
        />
      </section>
      <button type="button" className="secondary create-cancel" onClick={onCancel}>
        やめる
      </button>
    </div>
  );
}
