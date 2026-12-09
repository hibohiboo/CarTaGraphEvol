import { use } from 'react';
import { proposalStatus, type ProposalSummary } from '@cartagraph/core/proposal/summary.ts';

/** 提案の一覧の行。読み終わるまでは、外の Suspense が待つ */
export function ProposalItems({ list }: { list: Promise<ProposalSummary[]> }) {
  const items = use(list);
  if (items.length === 0) return <li>まだ提案はありません</li>;
  return items.map((p) => (
    <li key={p.number}>
      <span className={`badge ${p.state}`}>{proposalStatus(p)}</span>
      <a href={p.html_url} target="_blank" rel="noopener noreferrer">
        #{p.number} {p.title}
      </a>
    </li>
  ));
}
