import { startTransition, useActionState } from 'react';
import { hasChanges, type Changes } from '@cartagraph/core/scenario/changes.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { SentStatus, sentOf, type Sent } from '../../components/SentStatus.tsx';
import { openScenarioPr } from '../../lib/github.ts';
import { loadToken } from '../../lib/token-store.ts';

/** ボタンの文：コピーして作ったか、何を直したか */
function labelOf(c: Changes): string {
  if (c.copyOf !== undefined) return '新しいシナリオとして PR にする';
  const n = c.beats.length + c.removed.length;
  const what = [...(n > 0 ? [`${String(n)}場面`] : []), ...(c.head ? ['題とひとこと'] : [])];
  return `${what.join('と') || '0場面'}の直しを PR にする`;
}

/**
 * 直したシナリオを PR にする帯（#168）。直したものがあり、検査に通っているときだけ押せる。
 * PR を作るには「設定」のトークン（Contents と Pull requests の書き込み）が要る
 */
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
  const [sent, send, pending] = useActionState(
    async (): Promise<Sent> => {
      const token = loadToken();
      if (!token) return { at: 'error', message: '「設定」でトークンを入れると、PR を作れます' };
      return sentOf(openScenarioPr(original, draft, token), 'PR を作れませんでした');
    },
    { at: 'idle' },
  );
  const why = blocked > 0 ? `検査の問題が${String(blocked)}つあります` : '';
  return (
    <div className="write-bar">
      <button
        type="button"
        disabled={pending || !hasChanges(changes) || blocked > 0}
        onClick={() => {
          startTransition(send);
        }}
      >
        {labelOf(changes)}
      </button>
      {why ? <p className="status">{why}</p> : null}
      <SentStatus
        sent={sent}
        pending={pending}
        sending="PR を作っています…"
        done="PR を作りました"
      />
    </div>
  );
}
