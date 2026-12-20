import type { Roll } from '@cartagraph/core/scenario/types.ts';
import { setOptional } from '@cartagraph/core/scenario/write.ts';
import { LinesField } from '../../../components/form/LinesField.tsx';

/** 場面の選択肢：id と題 */
export interface BeatOption {
  id: string;
  title: string;
}

/**
 * 結果の部品（#168）：読む文・行き先・ダメージ。判定の失敗のときの結果にも使う。
 * 手に入れる札・装備・特徴などは、このフォームでは直さず、そのまま残す
 */
export function PlainFields<T extends Roll['failure']>({
  value,
  beats,
  onChange,
}: {
  value: T;
  beats: BeatOption[];
  onChange: (value: T) => void;
}) {
  return (
    <>
      <LinesField
        label="読む文"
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
            <option value="">とどまる</option>
            {beats.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}（{b.id}）
              </option>
            ))}
          </select>
        </label>
        <label>
          ダメージ
          <input
            type="number"
            min={0}
            value={value.hurt ?? 0}
            onChange={(e) => {
              const n = Number(e.target.value);
              onChange(setOptional(value, 'hurt', n > 0 ? n : undefined));
            }}
          />
        </label>
      </div>
    </>
  );
}
