import type { IssueSummary } from '@cartagraph/schema/github/api.ts';

export type ProposalSummary = IssueSummary;

export function proposalStatus(p: ProposalSummary): string {
  if (p.state === 'open') return '未対応';
  return p.state_reason === 'not_planned' ? '見送り' : '反映済み';
}
