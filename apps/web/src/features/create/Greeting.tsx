import { useState } from 'react';
import { normalizeName } from '@cartagraph/core/card/character.ts';
import type { Character, CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import { FacePicker } from '../../components/face/FacePicker.tsx';
import { NO_FACE } from '../../components/face/faces.ts';
import { BirthStep } from './BirthStep.tsx';
import { NAME_ERROR, NameField } from './NameField.tsx';

export function Greeting({
  book,
  onDone,
  onCancel,
}: {
  book: CharacterBook;
  onDone: (ch: Character) => void;
  onCancel: () => void;
}) {
  const [arrived, setArrived] = useState(false);
  const [raw, setRaw] = useState('');
  const [error, setError] = useState('');
  const [name, setName] = useState<string>();
  const [birth, setBirth] = useState<string>();
  const [face, setFace] = useState<Face>(NO_FACE);
  const cancel = (
    <button type="button" className="secondary create-cancel" onClick={onCancel}>
      やめる
    </button>
  );
  if (!arrived) {
    return (
      <div className="full-page">
        <section>
          <h1>冒険者ごっこ</h1>
          <p className="lead">冒険者にあこがれる子供は、どこの村にもいる。きみも、そのひとりだ。</p>
          <p className="lead">
            街の冒険者ギルドには、まだ行ったことがない。だから友だちと、納屋の裏に作った。ひっくり返した樽が受付で、受付嬢の役はネル。先輩冒険者の役は、トト。
          </p>
          <p className="lead">
            ごっこ遊びの決まりは、ひとつだけ。ネルが「ドラゴン」と言ったら、それはドラゴンだ。
          </p>
          <button
            type="button"
            onClick={() => {
              setArrived(true);
            }}
          >
            受付へ行く
          </button>
        </section>
        {cancel}
      </div>
    );
  }
  if (name && !birth) {
    return (
      <BirthStep
        book={book}
        ask={`ネル：「${name}さん、ですね。おうちは、どこですか？」`}
        onDone={(b) => {
          setBirth(b);
          window.scrollTo(0, 0);
        }}
        onCancel={onCancel}
      />
    );
  }
  return (
    <div className="full-page">
      <section>
        <h1>納屋裏の冒険者ギルド</h1>
        {name && birth ? (
          <>
            <p className="lead">ネル：「では、似顔絵をかきます」</p>
            <FacePicker face={face} onPick={setFace} />
            <button
              type="button"
              onClick={() => {
                onDone({ name, birth, face });
              }}
            >
              かいてもらう
            </button>
          </>
        ) : (
          <>
            <p className="lead">樽の向こうで、ネルがすましている。きょうのネルは、受付嬢だ。</p>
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
      {cancel}
    </div>
  );
}
