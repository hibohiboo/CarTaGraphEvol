import { useState } from 'react';
import { dealFrom, normalizeName } from '@cartagraph/core/card/character.ts';
import type { CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import { FacePicker } from '../../components/face/FacePicker.tsx';
import { FACE_IDS, NO_FACE } from '../../components/face/faces.ts';
import { NAME_ERROR, NameField } from './NameField.tsx';

const LEAD =
  '受付で、登録用紙を渡された。名前を書いて、顔を選ぶ。ここに書いた名前で、ギルドに呼ばれる。';

/** 「おまかせ」では顔もランダムに決めるが、自分で選んだ顔は変えない（#193） */
export function NameStep({
  book,
  lead = LEAD,
  onDone,
}: {
  book: CharacterBook;
  lead?: string | undefined;
  onDone: (name: string, face: Face) => void;
}) {
  const [raw, setRaw] = useState('');
  const [face, setFace] = useState<Face>(NO_FACE);
  const [picked, setPicked] = useState(false);
  const [error, setError] = useState('');
  return (
    <section>
      <h1>冒険者の登録</h1>
      <p className="lead">{lead}</p>
      <NameField
        book={book}
        name={raw}
        error={error}
        onName={(name) => {
          setRaw(name);
          setError('');
        }}
        onDraw={() => {
          if (!picked) setFace(dealFrom(FACE_IDS, 1)[0] ?? NO_FACE);
        }}
      />
      <FacePicker
        face={face}
        onPick={(f) => {
          setFace(f);
          setPicked(true);
        }}
      />
      <button
        type="button"
        onClick={() => {
          const name = normalizeName(raw);
          if (name) onDone(name, face);
          else setError(NAME_ERROR);
        }}
      >
        登録用紙を出す
      </button>
    </section>
  );
}
