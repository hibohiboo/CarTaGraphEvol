import type { SceneCard } from '@cartagraph/core/scenario/types.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';
import { OutcomeForm } from './OutcomeForm.tsx';
import type { BeatOption } from './PlainFields.tsx';

/**
 * 場面の札のフォーム（#168）：札（名前・系統・文）と、出したときの結果。足す・消すもできる。
 * 出てくる条件（after・when）は、このフォームでは直さず、そのまま残す
 */
export function SceneCardsForm({
  cards,
  beats,
  newId,
  onChange,
}: {
  cards: SceneCard[];
  beats: BeatOption[];
  /** 足す札の id */
  newId: string;
  onChange: (cards: SceneCard[]) => void;
}) {
  const put = (i: number, c: SceneCard) => {
    onChange(cards.map((x, j) => (j === i ? c : x)));
  };
  return (
    <fieldset className="part">
      <legend>場面の札</legend>
      {cards.map((c, i) => (
        <div key={c.card.id} className="part-item">
          <div className="field-row">
            <label>
              札の名前
              <input
                value={c.card.name}
                onChange={(e) => {
                  put(i, { ...c, card: { ...c.card, name: e.target.value } });
                }}
              />
            </label>
            <label>
              系統
              <select
                value={c.card.kind}
                onChange={(e) => {
                  const kind = KINDS.find((k) => k === e.target.value) ?? c.card.kind;
                  put(i, { ...c, card: { ...c.card, kind } });
                }}
              >
                {KINDS.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="field-block">
            <span className="field-label">札の文</span>
            <input
              value={c.card.text}
              onChange={(e) => {
                put(i, { ...c, card: { ...c.card, text: e.target.value } });
              }}
            />
          </label>
          {c.after || c.when ? (
            <p className="part-note">出てくる条件は、このフォームでは直せない（そのまま残す）</p>
          ) : null}
          <OutcomeForm
            outcome={c.outcome}
            beats={beats}
            onChange={(outcome) => {
              put(i, { ...c, outcome });
            }}
          />
          <button
            type="button"
            className="secondary"
            onClick={() => {
              onChange(cards.filter((_, j) => j !== i));
            }}
          >
            この札を消す
          </button>
        </div>
      ))}
      <button
        type="button"
        className="secondary"
        onClick={() => {
          const card = { id: newId, name: '', kind: KINDS[0], text: '' };
          onChange([...cards, { card, outcome: { text: [], from: 'seed' } }]);
        }}
      >
        場面の札を足す
      </button>
    </fieldset>
  );
}
