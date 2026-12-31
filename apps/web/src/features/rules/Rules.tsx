import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { gmMode } from '../../lib/mode-store.ts';
import { contents, gmContents } from './contents.ts';
import { GmGuide } from './gm/GmGuide.tsx';
import { Rulebook } from './Rulebook.tsx';
import { Toc } from './Toc.tsx';
import { WriterGuide } from './WriterGuide.tsx';
import './rules.css';

/** 開発向けの検査の一覧は、ここには出さず、裏側のページに出す（#167） */
export function Rules({ book, campaign }: { book: CharacterBook; campaign: Scenario[] }) {
  const gm = gmMode.load();
  return (
    <section className="rules">
      <h1>ルール</h1>
      <div className="rules-body">
        <Toc contents={gm ? [gmContents, ...contents] : contents} />
        <div className="rules-text">
          {gm ? <GmGuide campaign={campaign} /> : null}
          <Rulebook book={book} gm={gm} />
          <WriterGuide />
        </div>
      </div>
    </section>
  );
}
