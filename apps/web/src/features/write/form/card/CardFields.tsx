import type { ReactNode } from 'react';
import type { SceneCard } from '@cartagraph/core/scenario/types.ts';

/** id は自動で付け、見せるだけ */
export function CardFields<T extends SceneCard['card']>({
  card,
  children,
  onChange,
  onRemove,
}: {
  card: T;
  /** カード名の横に並べる欄 */
  children?: ReactNode;
  onChange: (c: T) => void;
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
        {children}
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
