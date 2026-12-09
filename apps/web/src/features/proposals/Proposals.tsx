import { useEffect, useState } from 'react';
import { proposalStatus, type ProposalSummary } from '@cartagraph/core/proposal/summary.ts';
import { listProposals } from '../../lib/github.ts';
import './proposals.css';

type Load =
  { at: 'loading' } | { at: 'done'; items: ProposalSummary[] } | { at: 'error'; message: string };

/** 送られた提案（Issue）の一覧と、その状態 */
export function Proposals() {
  const [load, setLoad] = useState<Load>({ at: 'loading' });
  useEffect(() => {
    const ac = new AbortController();
    listProposals(ac.signal)
      .then((items) => {
        setLoad({ at: 'done', items });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted) return;
        setLoad({ at: 'error', message: e instanceof Error ? e.message : '読めませんでした' });
      });
    return () => {
      ac.abort();
    };
  }, []);

  return (
    <section>
      <h1>提案</h1>
      <ul className="list">
        {load.at === 'loading' ? <li>読み込んでいます…</li> : null}
        {load.at === 'error' ? <li>{load.message}</li> : null}
        {load.at === 'done' && load.items.length === 0 ? <li>まだ提案はありません</li> : null}
        {load.at === 'done'
          ? load.items.map((p) => (
              <li key={p.number}>
                <span className={`badge ${p.state}`}>{proposalStatus(p)}</span>
                <a href={p.html_url} target="_blank" rel="noopener noreferrer">
                  #{p.number} {p.title}
                </a>
              </li>
            ))
          : null}
      </ul>
    </section>
  );
}
