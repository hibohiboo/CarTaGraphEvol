import { NAME_MAX, randomName } from '@cartagraph/core/card/character.ts';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import './create.css';

/** 名前が決まりに合わないときの知らせ */
export const NAME_ERROR = `名前は1〜${String(NAME_MAX)}文字で書いてください`;

/** 名前の欄。「おまかせ」で候補から選べる（#52）。onDraw は「おまかせ」を押したとき */
export function NameField({
  book,
  name,
  error,
  onName,
  onDraw,
}: {
  book: CharacterBook;
  name: string;
  error: string;
  onName: (name: string) => void;
  onDraw?: () => void;
}) {
  return (
    <>
      <div className="name-row">
        <input
          type="text"
          maxLength={20}
          placeholder={`名前（${String(NAME_MAX)}文字まで）`}
          aria-label="名前"
          value={name}
          onChange={(e) => {
            onName(e.target.value);
          }}
        />
        <button
          type="button"
          className="secondary"
          onClick={() => {
            onName(randomName(book));
            onDraw?.();
          }}
        >
          おまかせ
        </button>
      </div>
      {error ? <p className="status">{error}</p> : null}
    </>
  );
}
