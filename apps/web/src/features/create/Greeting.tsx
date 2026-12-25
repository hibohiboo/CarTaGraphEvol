import { useState } from 'react';
import { normalizeName } from '@cartagraph/core/card/character.ts';
import type { Character, CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import { FacePicker } from '../../components/face/FacePicker.tsx';
import { NO_FACE } from '../../components/face/faces.ts';
import { NAME_ERROR, NameField } from './NameField.tsx';

/**
 * 受付嬢ごっこ（#218）：納屋の裏で、ネルに聞かれて名前と顔を答える。これが子供の登録になり、そのまま1話目が始まる。
 * 生まれと職業は聞かない。
 */
export function Greeting({
  book,
  onDone,
  onCancel,
}: {
  book: CharacterBook;
  onDone: (ch: Character) => void;
  onCancel: () => void;
}) {
  const [raw, setRaw] = useState('');
  const [error, setError] = useState('');
  const [name, setName] = useState<string>();
  const [face, setFace] = useState<Face>(NO_FACE);
  return (
    <div className="full-page">
      <section>
        <h1>納屋裏の冒険者ギルド</h1>
        {name ? (
          <>
            <p className="lead">ネル：「{name}さん、ですね。似顔絵をかきます」</p>
            <FacePicker face={face} onPick={setFace} />
            <button
              type="button"
              onClick={() => {
                onDone({ name, face });
              }}
            >
              かいてもらう
            </button>
          </>
        ) : (
          <>
            <p className="lead">
              納屋の裏に、樽がひとつ、ひっくり返して置いてある。その向こうで、友だちのネルがすましている。
            </p>
            <p className="lead">ネル：「いらっしゃいませ。お名前は？」</p>
            <NameField
              book={book}
              name={raw}
              error={error}
              onName={(n) => {
                setRaw(n);
                setError('');
              }}
            />
            <button
              type="button"
              onClick={() => {
                const ok = normalizeName(raw);
                if (ok) setName(ok);
                else setError(NAME_ERROR);
              }}
            >
              名乗る
            </button>
          </>
        )}
      </section>
      <button type="button" className="secondary create-cancel" onClick={onCancel}>
        やめる
      </button>
    </div>
  );
}
