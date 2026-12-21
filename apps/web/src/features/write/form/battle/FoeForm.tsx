import type { Foe } from '@cartagraph/core/scenario/types.ts';
import { NumberField } from '../../../../components/form/NumberField.tsx';
import { MovesForm } from './MovesForm.tsx';

/** 敵のフォーム（#168）：名前・HP・速さ・回避と、行動。複製して、名前だけ変えることもできる */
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
