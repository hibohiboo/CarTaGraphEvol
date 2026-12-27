import type { Outcome } from '@cartagraph/core/scenario/types.ts';
import { setOptional } from '@cartagraph/core/scenario/write.ts';
import { NumberField } from '../../../components/form/NumberField.tsx';
import type { FormContext } from './context.ts';
import { PlainFields } from './PlainFields.tsx';

/** 判定を足したときの、目標値と失敗の結果の初め */
const FIRST_ROLL: NonNullable<Outcome['roll']> = {
  target: 7,
  failure: { text: [], from: 'seed' },
};

/** カードを出した結果のフォーム（#168）：文・行き先・ダメージと、判定（目標値と、失敗したときの結果） */
export function OutcomeForm({
  outcome,
  ctx,
  onChange,
}: {
  outcome: Outcome;
  ctx: FormContext;
  onChange: (o: Outcome) => void;
}) {
  const { roll } = outcome;
  return (
    <div className="outcome-form">
      <PlainFields value={outcome} ctx={ctx} onChange={onChange} />
      <label className="check">
        <input
          type="checkbox"
          checked={Boolean(roll)}
          onChange={(e) => {
            onChange(setOptional(outcome, 'roll', e.target.checked ? FIRST_ROLL : undefined));
          }}
        />
        判定する（2d6＋能力値が目標値以上で成功）
      </label>
      {roll ? (
        <div className="roll-form">
          <div className="field-row">
            <NumberField
              label="目標値"
              value={roll.target}
              min={2}
              max={12}
              onChange={(target) => {
                onChange({ ...outcome, roll: { ...roll, target } });
              }}
            />
          </div>
          <p className="field-label">失敗したとき</p>
          <PlainFields
            value={roll.failure}
            ctx={ctx}
            onChange={(failure) => {
              onChange({ ...outcome, roll: { ...roll, failure } });
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
