import { useState } from 'react';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import {
  changesOf,
  copyScenario,
  isNewScenarioId,
  leadsTo,
  withoutBeat,
} from '@cartagraph/core/scenario/changes.ts';
import { scenarioFile } from '@cartagraph/core/scenario/edit.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { withBeat } from '@cartagraph/core/scenario/write.ts';
import { BeatEditor } from './BeatEditor.tsx';
import { BeatPicker } from './BeatPicker.tsx';
import { IdTitleForm } from './IdTitleForm.tsx';
import { ScenarioHead } from './ScenarioHead.tsx';

/** 場面を消す前に確かめる。その場面へ行く結果があれば並べる */
function confirmRemove(s: Scenario, id: string): boolean {
  const from = leadsTo(s, id);
  const note =
    from.length > 0
      ? `\nこの場面へ行く結果があります。消したあと、行き先を直してください。\n${from.map((f) => `・${f}`).join('\n')}`
      : '';
  return window.confirm(`場面「${s.beats[id]?.title ?? id}」を消しますか？${note}`);
}

/**
 * シナリオを部品のフォームで直す（#168）：場面を選び、その場面を BeatEditor で直す。場面を足す・消す、
 * シナリオをコピーして新しいシナリオにする、もできる。直したものは、PR にするまでこの画面に持つ
 */
export function ScenarioEditor({
  book,
  original,
  ids,
  onBack,
}: {
  book: CharacterBook;
  original: Scenario;
  /** 今あるシナリオの id。コピーするとき、重ならない id にする */
  ids: string[];
  onBack: () => void;
}) {
  const [draft, setDraft] = useState(original);
  const [at, setAt] = useState(original.start);
  const copied = draft.id !== original.id;
  return (
    <section className="write">
      <button type="button" className="secondary" onClick={onBack}>
        シナリオ選びへ
      </button>
      <h1>{draft.title}</h1>
      {copied ? (
        <p className="status">
          「{original.title}」のコピー。PR で {scenarioFile(draft.id)} を足します
        </p>
      ) : (
        <IdTitleForm
          summary="コピーして新しいシナリオにする"
          idLabel="新しいシナリオの id（英小文字・数字・ハイフン）"
          button="コピーする"
          valid={(id) => isNewScenarioId(ids, id)}
          onSubmit={(id, title) => {
            setDraft(copyScenario(draft, id, title));
          }}
        />
      )}
      <ScenarioHead scenario={draft} onChange={setDraft} />
      <BeatPicker
        scenario={draft}
        at={at}
        changed={changesOf(original, draft).beats}
        onPick={setAt}
        onAdd={(id, title) => {
          setDraft(
            withBeat(draft, id, { title, text: [], sceneCards: [], byCard: {}, byKind: {} }),
          );
          setAt(id);
        }}
        onRemove={() => {
          if (!confirmRemove(draft, at)) return;
          setDraft(withoutBeat(draft, at));
          setAt(draft.start);
        }}
      />
      <BeatEditor book={book} original={original} draft={draft} at={at} onChange={setDraft} />
    </section>
  );
}
