import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { MOOD_MAX } from '@cartagraph/schema/game/scenario.ts';
import { KIND_IDS, KINDS } from '../../components/kind/kinds.ts';

/** シナリオの題・種別と雰囲気・ひとこと（#168・#187）。掲示板の札と貼り紙に出る */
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
        <span className="field-label">種別</span>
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
      <label className="field-block">
        <span className="field-label">
          雰囲気（{MOOD_MAX}文字まで。「{KINDS[scenario.kind].label}×{scenario.mood}」のように出る）
        </span>
        <input
          value={scenario.mood}
          maxLength={MOOD_MAX}
          onChange={(e) => {
            onChange({ ...scenario, mood: e.target.value });
          }}
        />
      </label>
      <label className="field-block">
        <span className="field-label">ひとこと（掲示板の貼り紙に出る）</span>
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
