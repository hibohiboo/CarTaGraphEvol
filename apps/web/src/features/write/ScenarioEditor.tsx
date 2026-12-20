import { useState } from 'react';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { checkScenario } from '@cartagraph/core/scenario/check.ts';
import { dealtIn } from '@cartagraph/core/scenario/dealt.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { changedBeats, newCardId, withBeat } from '@cartagraph/core/scenario/write.ts';
import type { AnswerOption } from './AnswersForm.tsx';
import { BeatForm } from './BeatForm.tsx';
import { BeatPicker } from './BeatPicker.tsx';
import { WriteBar } from './WriteBar.tsx';

/** 札に応じた結果の相手にできる札：キャラクターの札・特徴の札と、シナリオで配る・手に入る札 */
function cardOptions(book: CharacterBook, s: Scenario): AnswerOption[] {
  const all = [
    ...Object.values(book.cards),
    ...Object.values(book.features ?? {}),
    ...dealtIn(s).map((d) => d.card),
  ];
  const seen = new Set<string>();
  return all.flatMap((c) => {
    if (seen.has(c.id)) return [];
    seen.add(c.id);
    return [{ key: c.id, label: `${c.name}（${c.kind}）` }];
  });
}

/**
 * シナリオを部品のフォームで直す（#168）：場面を選び、部品を直す。直すたびに検査し、問題を下に出す。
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
  const beat = draft.beats[at];
  const beats = Object.entries(draft.beats).map(([id, b]) => ({ id, title: b.title }));
  const problems = checkScenario(draft, book);
  const changed = changedBeats(original, draft);
  return (
    <section className="write">
      <button type="button" className="secondary" onClick={onBack}>
        シナリオ選びへ
      </button>
      <h1>{draft.title}</h1>
      <BeatPicker
        scenario={draft}
        at={at}
        changed={changed}
        onPick={setAt}
        onAdd={(id, title) => {
          setDraft(
            withBeat(draft, id, { title, text: [], sceneCards: [], byCard: {}, byKind: {} }),
          );
          setAt(id);
        }}
      />
      {beat ? (
        <BeatForm
          key={at}
          beat={beat}
          beats={beats}
          cards={cardOptions(book, draft)}
          newCardId={newCardId(draft, at)}
          onChange={(b) => {
            setDraft(withBeat(draft, at, b));
          }}
        />
      ) : null}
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
      <WriteBar original={original} draft={draft} changed={changed} blocked={problems.length} />
    </section>
  );
}
