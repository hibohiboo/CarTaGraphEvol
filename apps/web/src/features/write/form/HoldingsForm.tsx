import type { Roll } from '@cartagraph/core/scenario/types.ts';
import { setOptional } from '@cartagraph/core/scenario/write.ts';
import type { FormContext } from './context.ts';
import { DealtForm } from './DealtForm.tsx';
import { LoseField } from './LoseField.tsx';

/**
 * 結果で手に入れるカード（gain）と失うカード（lose）（#168）。たいていの結果には無いので、畳んでおく。
 * 装備・特徴・思い出のカードは、このフォームでは直さず、そのまま残す
 */
export function HoldingsForm<T extends Roll['failure']>({
  value,
  ctx,
  onChange,
}: {
  value: T;
  ctx: FormContext;
  onChange: (value: T) => void;
}) {
  const gain = value.gain ?? [];
  const lose = value.lose ?? [];
  const kept = [
    value.equip ? '装備' : '',
    value.feature ? '特徴' : '',
    value.keepsake ? '思い出のカード' : '',
  ].filter(Boolean);
  return (
    <details className="holdings" open={gain.length + lose.length > 0}>
      <summary>手に入れるカード・失うカード（{gain.length + lose.length}）</summary>
      <DealtForm
        title="手に入れるカード"
        dealt={gain}
        ctx={ctx}
        onChange={(next) => {
          onChange(setOptional(value, 'gain', next.length > 0 ? next : undefined));
        }}
      />
      <LoseField
        lose={lose}
        ctx={ctx}
        onChange={(next) => {
          onChange(setOptional(value, 'lose', next.length > 0 ? next : undefined));
        }}
      />
      {kept.length > 0 ? (
        <p className="part-note">{kept.join('・')}は、このフォームでは直せない（そのまま残す）</p>
      ) : null}
    </details>
  );
}
