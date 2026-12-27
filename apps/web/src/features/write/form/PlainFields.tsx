import type { Roll } from '@cartagraph/core/scenario/types.ts';
import { setOptional } from '@cartagraph/core/scenario/write.ts';
import { LinesField } from '../../../components/form/LinesField.tsx';
import { NumberField } from '../../../components/form/NumberField.tsx';
import type { FormContext } from './context.ts';
import { HoldingsForm } from './HoldingsForm.tsx';

/**
 * 結果の部品（#168）：文章・行き先・ダメージと、手に入れる・失うカード。判定の失敗のときの結果にも使う。
 * 装備・特徴などは、このフォームでは直さず、そのまま残す
 */
export function PlainFields<T extends Roll['failure']>({
  value,
  ctx,
  onChange,
}: {
  value: T;
  ctx: FormContext;
  onChange: (value: T) => void;
}) {
  return (
    <>
      <LinesField
        label="結果の文章"
        lines={value.text}
        onChange={(text) => {
          onChange({ ...value, text });
        }}
      />
      <div className="field-row">
        <label>
          行き先
          <select
            value={value.to ?? ''}
            onChange={(e) => {
              onChange(setOptional(value, 'to', e.target.value || undefined));
            }}
          >
            <option value="">移動しない</option>
            {ctx.beats.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}（{b.id}）
              </option>
            ))}
          </select>
        </label>
        <NumberField
          label="ダメージ"
          value={value.hurt ?? 0}
          min={0}
          onChange={(n) => {
            onChange(setOptional(value, 'hurt', n > 0 ? n : undefined));
          }}
        />
      </div>
      <HoldingsForm value={value} ctx={ctx} onChange={onChange} />
    </>
  );
}
