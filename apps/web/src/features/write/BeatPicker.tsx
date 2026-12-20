import { useState } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { isNewBeatId } from '@cartagraph/core/scenario/write.ts';

/** 直す場面を選ぶ（#168）。直した場面には印を付ける。新しい場面も足せる（id と題） */
export function BeatPicker({
  scenario,
  at,
  changed,
  onPick,
  onAdd,
}: {
  scenario: Scenario;
  at: string;
  changed: string[];
  onPick: (id: string) => void;
  onAdd: (id: string, title: string) => void;
}) {
  const [id, setId] = useState('');
  const [title, setTitle] = useState('');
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
      <details>
        <summary>場面を足す</summary>
        <div className="field-row">
          <label>
            id（英小文字・数字・ハイフン）
            <input
              value={id}
              onChange={(e) => {
                setId(e.target.value);
              }}
            />
          </label>
          <label>
            題
            <input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
              }}
            />
          </label>
        </div>
        <button
          type="button"
          className="secondary"
          disabled={!isNewBeatId(scenario, id) || !title.trim()}
          onClick={() => {
            onAdd(id, title.trim());
            setId('');
            setTitle('');
          }}
        >
          足す
        </button>
      </details>
    </div>
  );
}
