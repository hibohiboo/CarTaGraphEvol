import type { Aim, Foe } from '@cartagraph/core/scenario/types.ts';
import { setOptional } from '@cartagraph/core/scenario/write.ts';
import { NumberField } from '../../../../components/form/NumberField.tsx';
import { MovesForm } from './MovesForm.tsx';

const AIMS: { value?: Aim; label: string }[] = [
  { label: 'HP のいちばん多い人' },
  { value: 'weak', label: 'HP のいちばん少ない人' },
  { value: 'last', label: '最後に攻撃してきた人' },
];

export function FoeForm({
  foe,
  onChange,
  onCopy,
  onRemove,
}: {
  foe: Foe;
  onChange: (foe: Foe) => void;
  onCopy: () => void;
  /** 敵は1体は要るので、最後の1体のときは無い */
  onRemove: (() => void) | undefined;
}) {
  return (
    <div className="part-item">
      <label className="field-block">
        <span className="field-label">敵の名前（id：{foe.id}）</span>
        <input
          value={foe.name}
          onChange={(e) => {
            onChange({ ...foe, name: e.target.value });
          }}
        />
      </label>
      <label className="field-block">
        <span className="field-label">
          見た目（敵を押すと読める
          {foe.guard ? '。受けるダメージが減る敵なので、かたそうに書く' : ''}）
        </span>
        <textarea
          rows={2}
          value={foe.look ?? ''}
          onChange={(e) => {
            onChange(setOptional(foe, 'look', e.target.value || undefined));
          }}
        />
      </label>
      <div className="field-row">
        <NumberField
          label="HP"
          value={foe.hp}
          min={1}
          onChange={(hp) => {
            onChange({ ...foe, hp });
          }}
        />
        <NumberField
          label="速さ"
          value={foe.speed}
          min={1}
          onChange={(speed) => {
            onChange({ ...foe, speed });
          }}
        />
        <NumberField
          label="回避"
          value={foe.evade}
          min={2}
          max={13}
          onChange={(evade) => {
            onChange({ ...foe, evade });
          }}
        />
      </div>
      <label className="field-block">
        <span className="field-label">ねらう相手</span>
        <select
          value={foe.aim ?? ''}
          onChange={(e) => {
            const picked = AIMS.find((a) => a.value === e.target.value);
            onChange(setOptional(foe, 'aim', picked?.value));
          }}
        >
          {AIMS.map((a) => (
            <option key={a.label} value={a.value ?? ''}>
              {a.label}
            </option>
          ))}
        </select>
      </label>
      <MovesForm
        moves={foe.moves}
        onChange={(moves) => {
          onChange({ ...foe, moves });
        }}
      />
      <div className="field-row">
        <button type="button" className="secondary" onClick={onCopy}>
          この敵を複製
        </button>
        <button type="button" className="secondary" disabled={!onRemove} onClick={onRemove}>
          この敵を消す
        </button>
      </div>
    </div>
  );
}
