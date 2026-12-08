import { useState } from 'react';
import { NAME_MAX, normalizeName, randomName } from '@cartagraph/core/card/character.ts';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import './create.css';

/** 名前を書く。1〜NAME_MAX 文字に整えられなければ、書き直してもらう。「おまかせ」で候補から選べる（#52） */
export function NameStep({
  book,
  onDone,
}: {
  book: CharacterBook;
  onDone: (name: string) => void;
}) {
  const [raw, setRaw] = useState('');
  const [error, setError] = useState('');
  return (
    <section>
      <h1>冒険者の登録</h1>
      <p className="lead">
        受付で、登録用紙を渡された。書くのは「名前」の欄だけ。ここに書いた名前で、ギルドに呼ばれる。
      </p>
      <div className="name-row">
        <input
          type="text"
          maxLength={20}
          placeholder={`名前（${String(NAME_MAX)}文字まで）`}
          aria-label="名前"
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value);
            setError('');
          }}
        />
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setRaw(randomName(book));
            setError('');
          }}
        >
          おまかせ
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          const name = normalizeName(raw);
          if (name) onDone(name);
          else setError(`名前は1〜${String(NAME_MAX)}文字で書いてください`);
        }}
      >
        登録用紙を出す
      </button>
      <p className="status">{error}</p>
      <p className="create-note">
        生まれと得意は、受付がくじで決めてくれる。冒険者証で確かめられる。
      </p>
    </section>
  );
}
