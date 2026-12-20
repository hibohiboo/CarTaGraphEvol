import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import { checkScenario } from '@cartagraph/core/scenario/check.ts';
import { dealtIn } from '@cartagraph/core/scenario/dealt.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { changesOf } from '@cartagraph/core/scenario/changes.ts';
import { newCardId, withBeat } from '@cartagraph/core/scenario/write.ts';
import type { AnswerOption } from './form/AnswersForm.tsx';
import { BeatForm } from './form/BeatForm.tsx';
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
 * 1つの場面を、部品のフォームで直す（#168）。直すたびにシナリオの検査を流し、問題を下に出し、PR の帯を置く。
 * 「書く」の画面と、遊んでいる途中の「場面を直す」で使う。直したシナリオ（draft）は呼ぶ側が持つ
 */
export function BeatEditor({
  book,
  original,
  draft,
  at,
  onChange,
}: {
  book: CharacterBook;
  /** 直す前のシナリオ（アプリが読んだもの） */
  original: Scenario;
  draft: Scenario;
  /** 直す場面の id */
  at: string;
  onChange: (draft: Scenario) => void;
}) {
  const beat = draft.beats[at];
  const beats = Object.entries(draft.beats).map(([id, b]) => ({ id, title: b.title }));
  const problems = checkScenario(draft, book);
  return (
    <div className="write">
      {beat ? (
        <BeatForm
          key={at}
          beat={beat}
          beats={beats}
          cards={cardOptions(book, draft)}
          newCardId={newCardId(draft, at)}
          onChange={(b) => {
            onChange(withBeat(draft, at, b));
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
      <WriteBar
        original={original}
        draft={draft}
        changes={changesOf(original, draft)}
        blocked={problems.length}
      />
    </div>
  );
}
