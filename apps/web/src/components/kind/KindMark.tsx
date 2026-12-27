import type { ScenarioKind } from '@cartagraph/core/scenario/types.ts';
import { KINDS } from './kinds.ts';
import './kind.css';

export function KindMark({
  kind,
  moods = [],
  size = 'small',
}: {
  kind: ScenarioKind;
  moods?: string[] | undefined;
  size?: 'small' | 'large';
}) {
  const { label, icon } = KINDS[kind];
  return (
    <span className={`kind-mark kind-${size}`}>
      <img src={icon} alt="" aria-hidden />
      <span className="kind-words">
        <span>{label}</span>
        {moods.map((m, i) => (
          <span key={`${String(i)}-${m}`}>×{m}</span>
        ))}
      </span>
    </span>
  );
}
