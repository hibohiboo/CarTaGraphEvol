import { NATURE_AXES, NATURE_NAMES } from '@cartagraph/core/scenario/natures.ts';
import type { SceneCard } from '@cartagraph/core/scenario/types.ts';
import { setOptional } from '@cartagraph/core/scenario/write.ts';
import { natureSchema } from '@cartagraph/schema/game/scenario.ts';
import { CardFields } from './card/CardFields.tsx';
import { blankCard, type FormContext } from './context.ts';
import { OutcomeForm } from './OutcomeForm.tsx';

/** 出てくる条件（after・when）は、このフォームでは直さず、そのまま残す */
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
      <legend>行動カード</legend>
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
          <label className="field-block">
            <span className="field-label">性格のタグ（遊ぶ人には出ない）</span>
            <select
              value={c.nature ?? ''}
              onChange={(e) => {
                const nature = natureSchema.safeParse(e.target.value).data;
                put(i, setOptional(c, 'nature', nature));
              }}
            >
              <option value="">無し</option>
              {NATURE_AXES.flat().map((n) => (
                <option key={n} value={n}>
                  {NATURE_NAMES[n]}
                </option>
              ))}
            </select>
          </label>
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
        行動カードを足す
      </button>
    </fieldset>
  );
}
