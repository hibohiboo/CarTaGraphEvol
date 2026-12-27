import { useState } from 'react';
import { drawCharacter } from '@cartagraph/core/card/character.ts';
import type { Character, CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import { DealStep } from './DealStep.tsx';
import { NameStep } from './NameStep.tsx';

export function Create({
  book,
  deal = false,
  onDone,
  onCancel,
}: {
  book: CharacterBook;
  deal?: boolean;
  onDone: (ch: Character) => void;
  onCancel: () => void;
}) {
  const [who, setWho] = useState<{ name: string; face: Face }>();
  const cancel = (
    <button type="button" className="secondary create-cancel" onClick={onCancel}>
      やめる
    </button>
  );
  if (deal && who) {
    return (
      <div className="full-page">
        <DealStep
          book={book}
          name={who.name}
          onDone={(ch) => {
            onDone({ ...ch, face: who.face });
          }}
        />
        {cancel}
      </div>
    );
  }
  return (
    <div className="full-page">
      <NameStep
        book={book}
        lead={
          deal
            ? '受付で、新しい登録用紙を渡された。まず名前を書き、顔を選ぶ。生まれと職業は、このあと配られるカードから選ぶ。'
            : undefined
        }
        onDone={(name, face) => {
          if (deal) setWho({ name, face });
          else onDone({ ...drawCharacter(book, name), face });
        }}
      />
      {cancel}
    </div>
  );
}
