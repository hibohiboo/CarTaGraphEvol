import { useState } from 'react';
import { dealFrom, normalizeName } from '@cartagraph/core/card/character.ts';
import type { CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import { FacePicker } from '../../components/face/FacePicker.tsx';
import { FACE_IDS, NO_FACE } from '../../components/face/faces.ts';
import { NAME_ERROR, NameField } from './NameField.tsx';

const LEAD =
  '受付で、登録用紙を渡された。名前を書いて、顔を選ぶ。ここに書いた名前で、ギルドに呼ばれる。';

/**
 * 名前を書く。1〜NAME_MAX 文字に整えられなければ、書き直してもらう。「おまかせ」で候補から選べる（#52）。
 * 顔もここで選ぶ（#193）。「おまかせ」では顔もランダムに決めるが、自分で選んだ顔は変えない。
 * lead で、上の文を差し替えられる（二人目からの登録。#132）
 */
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
