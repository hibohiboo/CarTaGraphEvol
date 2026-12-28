import { useState } from 'react';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { BirthView } from '../../components/card/BirthView.tsx';

export function BirthStep({
  book,
  ask,
  onDone,
}: {
  book: CharacterBook;
  ask: string;
  onDone: (birth: string) => void;
}) {
  const [picked, setPicked] = useState<string>();
  return (
    <>
      <p className="lead">{ask}</p>
      <div className="hand">
        {book.births.map((b) => (
          <BirthView
            key={b.id}
            birth={b}
            chosen={b.id === picked}
            onPick={() => {
              setPicked(b.id);
            }}
          />
        ))}
      </div>
      <button
        type="button"
        disabled={picked === undefined}
        onClick={() => {
          if (picked !== undefined) onDone(picked);
        }}
      >
        答える
      </button>
    </>
  );
}
