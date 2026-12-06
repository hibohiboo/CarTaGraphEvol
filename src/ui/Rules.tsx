import { rules as lintRules } from '../../lint-rules/index.ts';
import { REPO } from '../config.ts';
import { bookRules, scenarioRules } from '../scenario/check.ts';

const issueUrl = (n: number) => `https://github.com/${REPO.owner}/${REPO.name}/issues/${String(n)}`;

/** 守っているルールの一覧。中身はルールのファイルが正で、ここは写さずに読むだけ */
export function Rules() {
  return (
    <section>
      <h1>ルール</h1>
      <h2>シナリオ</h2>
      <ul className="list">
        {[...scenarioRules, ...bookRules].map((r) => (
          <li key={r.id}>
            {r.description}{' '}
            <a href={issueUrl(r.origin)} target="_blank" rel="noopener noreferrer">
              #{r.origin}
            </a>
          </li>
        ))}
      </ul>
      <h2>コード（oxlint）</h2>
      <ul className="list">
        {Object.entries(lintRules).map(([id, r]) => (
          <li key={id}>
            {r.meta.docs.description}{' '}
            <a href={r.meta.docs.url} target="_blank" rel="noopener noreferrer">
              きっかけ
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
