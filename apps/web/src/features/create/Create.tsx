import { drawCharacter } from '@cartagraph/core/card/character.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { NameStep } from './NameStep.tsx';

/**
 * キャラクターを作る：いまは名前だけ（#52）。生まれと職業は、登録するとき、ランダムに決める。
 * キャラメイクを作るときに、生まれ・職業を選べるように戻す。
 */
export function Create({ book, onDone }: { book: CharacterBook; onDone: (ch: Character) => void }) {
  return (
    <NameStep
      book={book}
      onDone={(name) => {
        onDone(drawCharacter(book, name));
      }}
    />
  );
}
