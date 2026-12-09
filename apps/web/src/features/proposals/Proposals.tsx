import { Suspense, useState } from 'react';
import { ErrorBoundary } from '../../lib/ErrorBoundary.tsx';
import { listProposals } from '../../lib/github.ts';
import { ProposalItems } from './ProposalItems.tsx';
import './proposals.css';

/** 送られた提案（Issue）の一覧と、その状態 */
export function Proposals() {
  // 開いたときに1回だけ読み始める（描画のたびに作り直すと、use() が待ち続ける）
  const [list] = useState(listProposals);
  return (
    <section>
      <h1>提案</h1>
      <ul className="list">
        <ErrorBoundary renderError={(e) => <li>{e.message}</li>}>
          <Suspense fallback={<li>読み込んでいます…</li>}>
            <ProposalItems list={list} />
          </Suspense>
        </ErrorBoundary>
      </ul>
    </section>
  );
}
