import type { ReactNode } from 'react';
import './guide.css';

/** 「？」（#237）：押すと、書くときの助けを下に開く。ふだんは閉じておく */
export function Help({ about, children }: { about: string; children: ReactNode }) {
  return (
    <details className="help">
      <summary aria-label={`${about}の助け`}>？</summary>
      <div className="help-body">{children}</div>
    </details>
  );
}
