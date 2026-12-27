import type { Credit } from './credit.ts';
import './credit.css';

export function CreditList({ credits }: { credits: Credit[] }) {
  return (
    <dl className="credit-list">
      {credits.map((c) => (
        <div key={c.name}>
          <dt>{c.name}</dt>
          <dd>
            {c.author}・
            {c.licenseUrl ? (
              <a href={c.licenseUrl} target="_blank" rel="noreferrer">
                {c.license}
              </a>
            ) : (
              c.license
            )}
            {c.source ? (
              <>
                ・
                <a href={c.source} target="_blank" rel="noreferrer">
                  配布ページ
                </a>
              </>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
