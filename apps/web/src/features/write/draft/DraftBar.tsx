import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { changesOf } from '@cartagraph/core/scenario/changes.ts';
import { checkScenario } from '@cartagraph/core/scenario/check.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { WriteBar } from '../WriteBar.tsx';

const OUTDATED =
  '直し始めたあとに、元のシナリオが変わっています。PR にするには、直しを捨てて、いまのシナリオから直してください';

export function DraftBar({
  book,
  original,
  draft,
  outdated = false,
}: {
  book: CharacterBook;
  /** アプリが読んだ、直す前のシナリオ */
  original: Scenario;
  draft: Scenario;
  outdated?: boolean;
}) {
  const problems = [
    ...(outdated ? [OUTDATED] : []),
    ...checkScenario(draft, book).map((p) => p.message),
  ];
  return (
    <>
      <h2>検査</h2>
      {problems.length === 0 ? (
        <p className="status">問題はありません</p>
      ) : (
        <ul className="problems">
          {problems.map((message, i) => (
            <li key={`${String(i)}:${message}`}>{message}</li>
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
