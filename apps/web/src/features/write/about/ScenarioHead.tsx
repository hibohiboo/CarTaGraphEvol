import type { ReactNode } from 'react';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { KIND_IDS, KINDS } from '../../../components/kind/kinds.ts';
import { MoodFields } from './MoodFields.tsx';

export function ScenarioHead({
  scenario,
  onChange,
  sample,
}: {
  scenario: Scenario;
  onChange: (s: Scenario) => void;
  /** 低い画面でも、先頭の欄と見本が離れないように、欄のあいだに置く */
  sample: ReactNode;
}) {
  return (
    <>
      <label className="field-block">
        <span className="field-label">シナリオ名</span>
        <input
          value={scenario.title}
          onChange={(e) => {
            onChange({ ...scenario, title: e.target.value });
          }}
        />
      </label>
      <label className="field-block">
        <span className="field-label">ひとこと（依頼のカードに出る）</span>
        <textarea
          value={scenario.summary}
          onChange={(e) => {
            onChange({ ...scenario, summary: e.target.value });
          }}
        />
      </label>
      {sample}
      <label className="field-block">
        <span className="field-label">依頼の種別</span>
        <select
          value={scenario.kind}
          onChange={(e) => {
            const kind = KIND_IDS.find((k) => k === e.target.value);
            if (kind) onChange({ ...scenario, kind });
          }}
        >
          {KIND_IDS.map((k) => (
            <option key={k} value={k}>
              {KINDS[k].label}
            </option>
          ))}
        </select>
      </label>
      <MoodFields
        key={scenario.id}
        moods={scenario.moods ?? []}
        onChange={(moods) => {
          // JSON で種別のすぐ下に並ぶように、種別の後ろに置く
          const { id, title, summary, kind, moods: _, ...rest } = scenario;
          onChange({ id, title, summary, kind, ...(moods.length > 0 ? { moods } : {}), ...rest });
        }}
      />
    </>
  );
}
