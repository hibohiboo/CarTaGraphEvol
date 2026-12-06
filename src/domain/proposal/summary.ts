import { isObject } from '../shape.ts';

export interface ProposalSummary {
  number: number;
  title: string;
  html_url: string;
  state: 'open' | 'closed';
  state_reason: string | null;
}

/** GitHub の Issue の返事から、一覧に要るところだけを取り出す。形が違うものは捨てる */
export function toProposalSummary(d: unknown): ProposalSummary | undefined {
  if (
    !isObject(d) ||
    typeof d.number !== 'number' ||
    typeof d.title !== 'string' ||
    typeof d.html_url !== 'string' ||
    (d.state !== 'open' && d.state !== 'closed')
  ) {
    return undefined;
  }
  return {
    number: d.number,
    title: d.title,
    html_url: d.html_url,
    state: d.state,
    state_reason: typeof d.state_reason === 'string' ? d.state_reason : null,
  };
}

/** 一覧での状態の呼び方 */
export function proposalStatus(p: ProposalSummary): string {
  if (p.state === 'open') return '未対応';
  return p.state_reason === 'not_planned' ? '見送り' : '反映済み';
}
