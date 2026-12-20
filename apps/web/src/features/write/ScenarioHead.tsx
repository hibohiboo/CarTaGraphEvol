import type { Scenario } from '@cartagraph/core/scenario/types.ts';

/** シナリオの題とひとこと（#168）。シナリオ選びのカードに出る */
export function ScenarioHead({
  scenario,
  onChange,
}: {
  scenario: Scenario;
  onChange: (s: Scenario) => void;
}) {
  return (
    <>
      <label className="field-block">
        <span className="field-label">シナリオの題</span>
        <input
          value={scenario.title}
          onChange={(e) => {
            onChange({ ...scenario, title: e.target.value });
          }}
        />
      </label>
      <label className="field-block">
        <span className="field-label">ひとこと（シナリオ選びのカードに出る）</span>
        <textarea
          value={scenario.summary}
          onChange={(e) => {
            onChange({ ...scenario, summary: e.target.value });
          }}
        />
      </label>
    </>
  );
}
