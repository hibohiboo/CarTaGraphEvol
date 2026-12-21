import type { Card } from '@cartagraph/core/card/types.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';

/** 札の欄（#168）：名前・系統・文と、札を消すボタン。id は自動で付け、見せるだけ */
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
          札の名前
          <input
            value={card.name}
            onChange={(e) => {
              onChange({ ...card, name: e.target.value });
            }}
          />
        </label>
        <label>
          系統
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
          この札を消す
        </button>
      </div>
      <label className="field-block">
        <span className="field-label">札の文（id：{card.id}）</span>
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
