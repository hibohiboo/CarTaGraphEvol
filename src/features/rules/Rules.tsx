import { rules as lintRules } from '../../../lint-rules/index.ts';
import { bookRules, scenarioRules } from '../../domain/scenario/check.ts';
import type { CharacterBook } from '../../domain/card/types.ts';
import { issueUrl } from '../../lib/github.ts';
import { Rulebook } from './Rulebook.tsx';

/**
 * ルール：遊び方（ルールブック）と、シナリオやコードを作るときに守っているルールの一覧。
 * 守るルールの中身はルールのファイルが正で、ここは写さずに読むだけ
 */
export function Rules({ book }: { book: CharacterBook }) {
  return (
    <section className="rules">
      <h1>ルール</h1>
      <Rulebook book={book} />
      <h2>作るときに守ること</h2>
      <p className="lead">シナリオとアプリを作るときの決まり。遊ぶだけなら読まなくてよい。</p>
      <h3>シナリオ</h3>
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
      <h3>コード（oxlint）</h3>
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
