import { hasChanges, type Changes } from '@cartagraph/core/scenario/changes.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { PrBar } from '../../components/form/PrBar.tsx';
import { openScenarioPr } from '../../lib/github.ts';

/** ボタンの文：コピーして作ったか、何を直したか */
function labelOf(c: Changes): string {
  if (c.copyOf !== undefined) return '新しいシナリオとして PR にする';
  const n = c.beats.length + c.removed.length;
  const what = [...(n > 0 ? [`${String(n)}シーン`] : []), ...(c.head ? ['見出し'] : [])];
  return `${what.join('と') || '0シーン'}の直しを PR にする`;
}

/** 直したシナリオを PR にする帯（#168）。直したものがあり、検査に通っているときだけ押せる */
export function WriteBar({
  original,
  draft,
  changes,
  blocked,
}: {
  original: Scenario;
  draft: Scenario;
  changes: Changes;
  /** 検査で見つかった問題の数。あれば PR にしない */
  blocked: number;
}) {
  return (
    <PrBar
      label={labelOf(changes)}
      changed={hasChanges(changes)}
      content={draft}
      blocked={blocked}
      open={(token) => openScenarioPr(original, draft, token)}
    />
  );
}
