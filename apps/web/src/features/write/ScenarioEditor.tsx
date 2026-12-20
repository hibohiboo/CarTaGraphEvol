import { useState } from 'react';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { changedBeats, withBeat } from '@cartagraph/core/scenario/write.ts';
import { BeatEditor } from './BeatEditor.tsx';
import { BeatPicker } from './BeatPicker.tsx';

/**
 * シナリオを部品のフォームで直す（#168）：場面を選び、その場面を BeatEditor で直す。場面も足せる。
 * 直したものは、PR にするまでこの画面に持つ
 */
export function ScenarioEditor({
  book,
  original,
  onBack,
}: {
  book: CharacterBook;
  original: Scenario;
  onBack: () => void;
}) {
  const [draft, setDraft] = useState(original);
  const [at, setAt] = useState(original.start);
  return (
    <section className="write">
      <button type="button" className="secondary" onClick={onBack}>
        シナリオ選びへ
      </button>
      <h1>{draft.title}</h1>
      <BeatPicker
        scenario={draft}
        at={at}
        changed={changedBeats(original, draft)}
        onPick={setAt}
        onAdd={(id, title) => {
          setDraft(
            withBeat(draft, id, { title, text: [], sceneCards: [], byCard: {}, byKind: {} }),
          );
          setAt(id);
        }}
      />
      <BeatEditor book={book} original={original} draft={draft} at={at} onChange={setDraft} />
    </section>
  );
}
