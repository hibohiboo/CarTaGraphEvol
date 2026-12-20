import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { Rulebook } from './Rulebook.tsx';
import { Toc } from './Toc.tsx';
import { WriterGuide } from './WriterGuide.tsx';
import './rules.css';

/**
 * ルール（#62）：遊ぶ人へ、シナリオを書く人へ、の2つの部と、左の目次。
 * 検査の一覧（開発向け）は、ここには出さず、裏側の検査の一覧のページに出す（#167）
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
        </div>
      </div>
    </section>
  );
}
