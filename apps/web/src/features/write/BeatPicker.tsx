import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { isNewBeatId } from '@cartagraph/core/scenario/write.ts';
import { IdTitleForm } from './IdTitleForm.tsx';

/**
 * 直す場面を選ぶ（#168）。直した場面には印を付ける。
 * 選んだ場面を消せ（始まりの場面は消せない）、新しい場面も足せる（id と題）
 */
export function BeatPicker({
  scenario,
  at,
  changed,
  onPick,
  onAdd,
  onRemove,
}: {
  scenario: Scenario;
  at: string;
  changed: string[];
  onPick: (id: string) => void;
  onAdd: (id: string, title: string) => void;
  onRemove: () => void;
}) {
  return (
    <div className="beat-picker">
      <label className="field-block">
        <span className="field-label">直す場面</span>
        <select
          value={at}
          onChange={(e) => {
            onPick(e.target.value);
          }}
        >
          {Object.entries(scenario.beats).map(([k, b]) => (
            <option key={k} value={k}>
              {changed.includes(k) ? '＊' : ''}
              {b.title}（{k}）
            </option>
          ))}
        </select>
      </label>
      <div className="field-row">
        <button
          type="button"
          className="secondary"
          disabled={at === scenario.start}
          title={at === scenario.start ? '始まりの場面は消せません' : undefined}
          onClick={onRemove}
        >
          この場面を消す
        </button>
      </div>
      <IdTitleForm
        summary="場面を足す"
        idLabel="id（英小文字・数字・ハイフン）"
        button="足す"
        valid={(id) => isNewBeatId(scenario, id)}
        onSubmit={onAdd}
      />
    </div>
  );
}
