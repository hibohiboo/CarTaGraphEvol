import type { Outcome } from '@cartagraph/core/scenario/types.ts';
import { KINDS, TOPICS } from '@cartagraph/schema/game/card.ts';
import { setOptional } from '@cartagraph/core/scenario/write.ts';
import { NumberField } from '../../../components/form/NumberField.tsx';
import { KindField } from './card/KindField.tsx';
import type { FormContext } from './context.ts';
import { PlainFields } from './PlainFields.tsx';

const FIRST_ROLL: NonNullable<Outcome['roll']> = {
  kind: KINDS[0],
  target: 7,
  failure: { text: [], from: 'seed' },
};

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
        判定する（2d6＋ボーナスが目標値以上で成功）
      </label>
      {roll ? (
        <div className="roll-form">
          <div className="field-row">
            <KindField
              label="種類（足す能力値が決まる）"
              kind={roll.kind}
              onChange={(kind) => {
                onChange({ ...outcome, roll: { ...roll, kind } });
              }}
            />
            <NumberField
              label="目標値"
              value={roll.target}
              min={2}
              max={12}
              onChange={(target) => {
                onChange({ ...outcome, roll: { ...roll, target } });
              }}
            />
            <label>
              タグ（合う特徴なら＋1）
              <select
                value={roll.topic ?? ''}
                onChange={(e) => {
                  const topic = TOPICS.find((t) => t === e.target.value);
                  onChange({ ...outcome, roll: setOptional(roll, 'topic', topic) });
                }}
              >
                <option value="">なし</option>
                {TOPICS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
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
