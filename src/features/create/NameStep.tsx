import { useState } from 'react';
import { NAME_MAX, normalizeName } from '../../domain/card/character.ts';

/** 名前を書く。1〜NAME_MAX 文字に整えられなければ、書き直してもらう */
export function NameStep({
  onBack,
  onDone,
}: {
  onBack: () => void;
  onDone: (name: string) => void;
}) {
  const [raw, setRaw] = useState('');
  const [error, setError] = useState('');
  return (
    <section>
      <h1>名前</h1>
      <p className="lead">最後の欄は「名前」。ここに書いた名前で、ギルドに呼ばれる。</p>
      <input
        type="text"
        maxLength={20}
        placeholder={`名前（${String(NAME_MAX)}文字まで）`}
        aria-label="名前"
        value={raw}
        onChange={(e) => {
          setRaw(e.target.value);
        }}
      />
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
      <button type="button" className="secondary" onClick={onBack}>
        得意を選び直す
      </button>
    </section>
  );
}
