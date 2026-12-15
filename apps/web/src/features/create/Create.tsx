import { drawCharacter } from '@cartagraph/core/card/character.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { NameStep } from './NameStep.tsx';

/**
 * キャラクターを作る：いまは名前だけ（#52）。生まれと職業は、登録するとき、ランダムに決める。
 * 二人目からは、生まれ・職業の札を配って選べるようにする（#132）。
 * onCancel があれば（名簿に冒険者がいれば）、登録をやめて戻れる。
 */
export function Create({
  book,
  onDone,
  onCancel,
}: {
  book: CharacterBook;
  onDone: (ch: Character) => void;
  onCancel?: () => void;
}) {
  return (
    <NameStep
      book={book}
      onCancel={onCancel}
      onDone={(name) => {
        onDone(drawCharacter(book, name));
      }}
    />
  );
}
