import type { Card } from '@cartagraph/core/card/types.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';

/** カードの欄（#168）：名前・種類・文と、カードを消すボタン。id は自動で付け、見せるだけ */
export function CardFields({
  card,
  onChange,
  onRemove,
}: {
  card: Card;
  onChange: (c: Card) => void;
  onRemove: () => void;
}) {
  return (
    <>
      <div className="field-row">
        <label>
          カード名
          <input
            value={card.name}
            onChange={(e) => {
              onChange({ ...card, name: e.target.value });
            }}
          />
        </label>
        <label>
          カードの種類
          <select
            value={card.kind}
            onChange={(e) => {
              onChange({ ...card, kind: KINDS.find((k) => k === e.target.value) ?? card.kind });
            }}
          >
            {KINDS.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <button type="button" className="secondary" onClick={onRemove}>
          このカードを消す
        </button>
      </div>
      <label className="field-block">
        <span className="field-label">カードの文章（id：{card.id}）</span>
        <input
          value={card.text}
          onChange={(e) => {
            onChange({ ...card, text: e.target.value });
          }}
        />
      </label>
    </>
  );
}
