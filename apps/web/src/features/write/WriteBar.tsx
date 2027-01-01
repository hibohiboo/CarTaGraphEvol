import { hasChanges, type Changes } from '@cartagraph/core/scenario/changes.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { PrBar } from '../../components/form/PrBar.tsx';
import { openScenarioPr } from '../../lib/github.ts';

function labelOf(c: Changes): string {
  if (c.copyOf !== undefined) return '新しいシナリオとして PR にする';
  const n = c.beats.length + c.removed.length;
  const what = [
    ...(n > 0 ? [`${String(n)}シーン`] : []),
    ...(c.head ? ['依頼の説明'] : []),
    ...(c.gm ? ['GM向け'] : []),
  ];
  return `${what.join('と') || '0シーン'}の直しを PR にする`;
}

export function WriteBar({
  original,
  draft,
  changes,
  problemCount,
  sent,
  onSent,
}: {
  original: Scenario;
  draft: Scenario;
  changes: Changes;
  problemCount: number;
  sent: () => Scenario[];
  onSent: ((scenario: Scenario) => void) | undefined;
}) {
  return (
    <PrBar
      label={labelOf(changes)}
      changed={hasChanges(changes)}
      content={draft}
      problemCount={problemCount}
      open={async (token) => {
        const created = await openScenarioPr(
          { before: original, after: draft, sent: sent() },
          token,
        );
        onSent?.(draft);
        return created;
      }}
    />
  );
}
