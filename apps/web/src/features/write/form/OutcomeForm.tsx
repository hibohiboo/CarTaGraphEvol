import type { Outcome } from '@cartagraph/core/scenario/types.ts';
import { setOptional } from '@cartagraph/core/scenario/write.ts';
import { PlainFields, type BeatOption } from './PlainFields.tsx';

/** 判定を足したときの、目標と失敗の結果の初め */
const FIRST_ROLL: NonNullable<Outcome['roll']> = {
  target: 7,
  failure: { text: [], from: 'seed' },
};

/** 札を出した結果のフォーム（#168）：文・行き先・ダメージと、判定（目標と、失敗したときの結果） */
export function OutcomeForm({
  outcome,
  beats,
  onChange,
}: {
  outcome: Outcome;
  beats: BeatOption[];
  onChange: (o: Outcome) => void;
}) {
  const { roll } = outcome;
  return (
    <div className="outcome-form">
      <PlainFields value={outcome} beats={beats} onChange={onChange} />
      <label className="check">
        <input
          type="checkbox"
          checked={Boolean(roll)}
          onChange={(e) => {
            onChange(setOptional(outcome, 'roll', e.target.checked ? FIRST_ROLL : undefined));
          }}
        />
        判定する（2d6＋能力値が目標以上で成功）
      </label>
      {roll ? (
        <div className="roll-form">
          <label>
            目標
            <input
              type="number"
              min={2}
              max={12}
              value={roll.target}
              onChange={(e) => {
                onChange({ ...outcome, roll: { ...roll, target: Number(e.target.value) } });
              }}
            />
          </label>
          <p className="field-label">失敗したとき</p>
          <PlainFields
            value={roll.failure}
            beats={beats}
            onChange={(failure) => {
              onChange({ ...outcome, roll: { ...roll, failure } });
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
