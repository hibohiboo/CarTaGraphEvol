import type { SyntheticEvent } from 'react';
import type { Credit } from './credit.ts';
import { CreditList } from './CreditList.tsx';
import './credit.css';

/** 開いた中身が下に隠れていたら、見えるところまで送る */
export function reveal(e: SyntheticEvent<HTMLDetailsElement>) {
  if (e.currentTarget.open) e.currentTarget.scrollIntoView({ block: 'nearest' });
}

/** 「利用素材」（#185）：使っている絵の作者・利用規約。ふだんは閉じておき、いちばん下に控えめに置く。同じ絵は1度だけ書く */
export function Credits({ credits }: { credits: Credit[] }) {
  return (
    <details className="credits" onToggle={reveal}>
      <summary>利用素材</summary>
      <CreditList credits={[...new Set(credits)]} />
    </details>
  );
}
