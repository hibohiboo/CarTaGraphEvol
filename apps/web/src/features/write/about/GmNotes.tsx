import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { LinesField } from '../../../components/form/LinesField.tsx';

/** 空の欄は、JSON に残さない */
export function GmNotes({
  scenario,
  onChange,
}: {
  scenario: Scenario;
  onChange: (s: Scenario) => void;
}) {
  const put = (key: 'outline' | 'background') => (lines: string[]) => {
    // JSON で依頼の説明のすぐ下に並ぶように、雰囲気の後ろに置く
    const { id, title, summary, kind, moods, gm: old, ...rest } = scenario;
    const now = { outline: old?.outline ?? [], background: old?.background ?? [], [key]: lines };
    const gm = {
      ...(now.outline.length > 0 ? { outline: now.outline } : {}),
      ...(now.background.length > 0 ? { background: now.background } : {}),
    };
    onChange({
      id,
      title,
      summary,
      kind,
      ...(moods ? { moods } : {}),
      ...(Object.keys(gm).length > 0 ? { gm } : {}),
      ...rest,
    });
  };
  return (
    <div key={scenario.id}>
      <p className="lead">遊ぶ画面には出ない。</p>
      <LinesField
        label="概要（話の流れを、結末まで）"
        lines={scenario.gm?.outline ?? []}
        onChange={put('outline')}
      />
      <LinesField
        label="シナリオ背景（話の前に何があったか、だれが何を隠しているか）"
        lines={scenario.gm?.background ?? []}
        onChange={put('background')}
      />
    </div>
  );
}
