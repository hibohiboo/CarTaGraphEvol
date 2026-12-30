import { useState } from 'react';
import { dealFrom, normalizeName } from '@cartagraph/core/card/character.ts';
import type { Card, CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import { FacePicker } from '../../components/face/FacePicker.tsx';
import { FACE_ERROR, FACE_IDS } from '../../components/face/faces.ts';
import { CreateHand } from './CreateHand.tsx';
import { NAME_ERROR, NameField } from './NameField.tsx';

const PAPER: Card = {
  id: 'paper',
  name: '登録用紙',
  text: '書いた名前と顔で、登録する。',
  kind: '話術',
};

/** 「おまかせ」では顔もランダムに決めるが、自分で選んだ顔は変えない（#193） */
export function NameStep({
  book,
  onDone,
  onCancel,
}: {
  book: CharacterBook;
  onDone: (name: string, face: Face) => void;
  onCancel: () => void;
}) {
  const [raw, setRaw] = useState('');
  const [face, setFace] = useState<Face>();
  const [picked, setPicked] = useState(false);
  const [error, setError] = useState('');
  return (
    <>
      <section>
        <h1>冒険者の登録</h1>
        <p className="lead">
          受付で、登録用紙を渡された。名前を書いて、顔を選ぶ。ここに書いた名前で、ギルドに呼ばれる。
        </p>
        <NameField
          book={book}
          name={raw}
          error={error}
          onName={(name) => {
            setRaw(name);
            setError('');
          }}
          onDraw={() => {
            if (!picked) setFace(dealFrom(FACE_IDS, 1)[0]);
          }}
        />
        <FacePicker
          face={face}
          onPick={(f) => {
            setFace(f);
            setError('');
            setPicked(true);
          }}
        />
      </section>
      <CreateHand
        cards={[PAPER]}
        leave="登録をやめて、もどる。"
        onPut={() => {
          const name = normalizeName(raw);
          if (name && face) onDone(name, face);
          else setError(name ? FACE_ERROR : NAME_ERROR);
        }}
        onCancel={onCancel}
      />
    </>
  );
}
