import { useState } from 'react';
import { NAME_MAX, normalizeName, randomName } from '@cartagraph/core/card/character.ts';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import './create.css';

/**
 * 名前を書く。1〜NAME_MAX 文字に整えられなければ、書き直してもらう。「おまかせ」で候補から選べる（#52）。
 * onCancel があれば「やめる」で戻れる（#132）
 */
export function NameStep({
  book,
  onDone,
  onCancel,
}: {
  book: CharacterBook;
  onDone: (name: string) => void;
  onCancel?: (() => void) | undefined;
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
      {onCancel ? (
        <button type="button" className="secondary" onClick={onCancel}>
          やめる
        </button>
      ) : null}
      <p className="status">{error}</p>
    </section>
  );
}
