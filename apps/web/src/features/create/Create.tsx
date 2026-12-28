import { drawCharacter } from '@cartagraph/core/card/character.ts';
import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { NameStep } from './NameStep.tsx';

export function Create({
  book,
  onDone,
  onCancel,
}: {
  book: CharacterBook;
  onDone: (ch: Character) => void;
  onCancel: () => void;
}) {
  return (
    <div className="full-page">
      <NameStep
        book={book}
        onDone={(name, face) => {
          onDone({ ...drawCharacter(book, name), face });
        }}
      />
      <button type="button" className="secondary create-cancel" onClick={onCancel}>
        やめる
      </button>
    </div>
  );
}
