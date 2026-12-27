import type { SceneCard } from '@cartagraph/core/scenario/types.ts';
import { CardFields } from './CardFields.tsx';
import { blankCard, type FormContext } from './context.ts';
import { OutcomeForm } from './OutcomeForm.tsx';

/**
 * シーンのカードのフォーム（#168）：カード（名前・種類・文）と、出したときの結果。足す・消すもできる。
 * 出てくる条件（after・when）は、このフォームでは直さず、そのまま残す
 */
export function SceneCardsForm({
  cards,
  ctx,
  onChange,
}: {
  cards: SceneCard[];
  ctx: FormContext;
  onChange: (cards: SceneCard[]) => void;
}) {
  const put = (i: number, c: SceneCard) => {
    onChange(cards.map((x, j) => (j === i ? c : x)));
  };
  return (
    <fieldset className="part">
      <legend>シーンのカード</legend>
      {cards.map((c, i) => (
        <div key={c.card.id} className="part-item">
          <CardFields
            card={c.card}
            onChange={(card) => {
              put(i, { ...c, card });
            }}
            onRemove={() => {
              onChange(cards.filter((_, j) => j !== i));
            }}
          />
          {c.after || c.when ? (
            <p className="part-note">出てくる条件は、このフォームでは直せない（そのまま残す）</p>
          ) : null}
          <OutcomeForm
            outcome={c.outcome}
            ctx={ctx}
            onChange={(outcome) => {
              put(i, { ...c, outcome });
            }}
          />
        </div>
      ))}
      <button
        type="button"
        className="secondary"
        onClick={() => {
          onChange([
            ...cards,
            { card: blankCard(ctx.newCardId), outcome: { text: [], from: 'seed' } },
          ]);
        }}
      >
        シーンのカードを足す
      </button>
    </fieldset>
  );
}
