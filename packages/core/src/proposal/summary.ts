/**
 * 提案の一覧の1件。形の正は @cartagraph/schema の github/api.ts（GitHub の Issue の返事、#81）で、ここは型だけを読む。
 */
import type { IssueSummary } from '@cartagraph/schema/github/api.ts';

export type ProposalSummary = IssueSummary;

/** 一覧での状態の呼び方 */
export function proposalStatus(p: ProposalSummary): string {
  if (p.state === 'open') return '未対応';
  return p.state_reason === 'not_planned' ? '見送り' : '反映済み';
}
