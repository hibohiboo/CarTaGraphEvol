import { hasChanges, type Changes } from '@cartagraph/core/scenario/changes.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { PrBar } from '../../components/form/PrBar.tsx';
import { openScenarioPr } from '../../lib/github.ts';

function labelOf(c: Changes): string {
  if (c.copyOf !== undefined) return '新しいシナリオとして PR にする';
  const n = c.beats.length + c.removed.length;
  const what = [...(n > 0 ? [`${String(n)}シーン`] : []), ...(c.head ? ['見出し'] : [])];
  return `${what.join('と') || '0シーン'}の直しを PR にする`;
}

export function WriteBar({
  original,
  draft,
  changes,
  problemCount,
}: {
  original: Scenario;
  draft: Scenario;
  changes: Changes;
  problemCount: number;
}) {
  return (
    <PrBar
      label={labelOf(changes)}
      changed={hasChanges(changes)}
      content={draft}
      problemCount={problemCount}
      open={(token) => openScenarioPr(original, draft, token)}
    />
  );
}
