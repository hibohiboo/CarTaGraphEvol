import type { Dealt } from '@cartagraph/core/scenario/types.ts';
import { setOptional } from '@cartagraph/core/scenario/write.ts';
import { CardFields } from './CardFields.tsx';
import { blankCard, type FormContext } from './context.ts';

const GROUPS = ['持ち物', '仲間'] as const;

/**
 * 仲間・持ち物のカードの並び（#168）：シーンで配るカード（deal）と、結果で手に入れるカード（gain）。
 * カードごとに、区分（仲間か持ち物か）と、仲間のカードならだれのカードかを選ぶ。足す・消すもできる
 */
export function DealtForm({
  title,
  dealt,
  ctx,
  onChange,
}: {
  title: string;
  dealt: Dealt[];
  ctx: FormContext;
  onChange: (dealt: Dealt[]) => void;
}) {
  const put = (i: number, d: Dealt) => {
    onChange(dealt.map((x, j) => (j === i ? d : x)));
  };
  return (
    <fieldset className="part">
      <legend>{title}</legend>
      {dealt.map((d, i) => (
        <div key={d.card.id} className="part-item">
          <div className="field-row">
            <label>
              区分
              <select
                value={d.group}
                onChange={(e) => {
                  const group = GROUPS.find((g) => g === e.target.value) ?? d.group;
                  put(i, setOptional({ ...d, group }, 'companion', undefined));
                }}
              >
                {GROUPS.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
            {d.group === '仲間' ? (
              <label>
                カードの持ち主
                <select
                  value={d.companion ?? ''}
                  onChange={(e) => {
                    put(i, setOptional(d, 'companion', e.target.value || undefined));
                  }}
                >
                  <option value="">なし</option>
                  {ctx.companions.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>
          <CardFields
            card={d.card}
            onChange={(card) => {
              put(i, { ...d, card });
            }}
            onRemove={() => {
              onChange(dealt.filter((_, j) => j !== i));
            }}
          />
        </div>
      ))}
      <button
        type="button"
        className="secondary"
        onClick={() => {
          onChange([...dealt, { group: GROUPS[0], card: blankCard(ctx.newCardId) }]);
        }}
      >
        {title}を足す
      </button>
    </fieldset>
  );
}
