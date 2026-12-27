import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { changesOf } from '@cartagraph/core/scenario/changes.ts';
import { checkScenario } from '@cartagraph/core/scenario/check.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { WriteBar } from './WriteBar.tsx';

export function DraftBar({
  book,
  original,
  draft,
}: {
  book: CharacterBook;
  /** アプリが読んだ、直す前のシナリオ */
  original: Scenario;
  draft: Scenario;
}) {
  const problems = checkScenario(draft, book);
  return (
    <>
      <h2>検査</h2>
      {problems.length === 0 ? (
        <p className="status">問題はありません</p>
      ) : (
        <ul className="problems">
          {problems.map((p, i) => (
            <li key={`${String(i)}:${p.rule}`}>{p.message}</li>
          ))}
        </ul>
      )}
      <WriteBar
        original={original}
        draft={draft}
        changes={changesOf(original, draft)}
        problemCount={problems.length}
      />
    </>
  );
}
