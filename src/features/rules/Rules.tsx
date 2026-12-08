import { rules as lintRules } from '../../../lint-rules/index.ts';
import type { CharacterBook } from '../../domain/card/types.ts';
import { Heading } from './Heading.tsx';
import { Rulebook } from './Rulebook.tsx';
import { Toc } from './Toc.tsx';
import { WriterGuide } from './WriterGuide.tsx';
import './rules.css';

/**
 * ルール（#62）：遊ぶ人へ、シナリオを書く人へ、付録（アプリのコードの決まり）の3つの部と、左の目次。
 * コードの決まりの中身はルールのファイルが正で、ここは写さずに読むだけ
 */
export function Rules({ book }: { book: CharacterBook }) {
  return (
    <section className="rules">
      <h1>ルール</h1>
      <div className="rules-body">
        <Toc />
        <div className="rules-text">
          <Rulebook book={book} />
          <WriterGuide />
          <Heading id="code" level={2} />
          <p className="lead">アプリを作る人向け。コードは oxlint で、次の決まりを検査している。</p>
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
        </div>
      </div>
    </section>
  );
}
