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
import type { World } from '@cartagraph/core/world/world.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { isNewBeatId, withBeat } from '@cartagraph/core/scenario/write.ts';
import { Help } from '../../components/guide/Help.tsx';
import { StoryGuide } from '../../components/guide/StoryGuide.tsx';
import { SceneBoard } from './board/SceneBoard.tsx';
import { SceneModal } from './board/SceneModal.tsx';
import { BeatPart } from './BeatPart.tsx';
import { DraftBar } from './DraftBar.tsx';
import { IdTitleForm } from './IdTitleForm.tsx';
import { ScenarioHead } from './ScenarioHead.tsx';

/** シーンを消す前に確かめる。そのシーンへ行く結果があれば並べる */
function confirmRemove(s: Scenario, id: string): boolean {
  const from = leadsTo(s, id);
  const note =
    from.length > 0
      ? `\nこのシーンへ行く結果があります。消したあと、行き先を直してください。\n${from.map((f) => `・${f}`).join('\n')}`
      : '';
  return window.confirm(`シーン「${s.beats[id]?.title ?? id}」を消しますか？${note}`);
}

/**
 * シナリオを直す（#168）：シーンカードのボードで全体を見渡し、カードを押すと、そのシーンを窓で直す（#237）。シーンを足す・消す、
 * シナリオをコピーして新しいシナリオにする、もできる。直したものは、PR にするまでこの画面に持つ
 */
export function ScenarioEditor({
  book,
  world,
  original,
  ids,
  onBack,
}: {
  book: CharacterBook;
  world: World;
  original: Scenario;
  /** 今あるシナリオの id。コピーするとき、重ならない id にする */
  ids: string[];
  onBack: () => void;
}) {
  const [draft, setDraft] = useState(original);
  /** 窓で直しているシーン */
  const [at, setAt] = useState<string>();
  const copied = draft.id !== original.id;
  return (
    <section className="write">
      <button type="button" className="secondary" onClick={onBack}>
        シナリオ選びへ
      </button>
      <h1>{draft.title}</h1>
      <Help about="話の組み立て">
        <StoryGuide />
      </Help>
      <SceneBoard
        scenario={draft}
        world={world}
        changed={changesOf(original, draft).beats}
        onPick={setAt}
      />
      {at === undefined ? null : (
        <SceneModal
          scenario={draft}
          at={at}
          onRemove={() => {
            if (!confirmRemove(draft, at)) return;
            setDraft(withoutBeat(draft, at));
            setAt(undefined);
          }}
          onClose={() => {
            setAt(undefined);
          }}
        >
          <BeatPart book={book} world={world} draft={draft} at={at} onChange={setDraft} />
        </SceneModal>
      )}
      <IdTitleForm
        summary="シーンを足す"
        idLabel="シーンの id（英小文字・数字・ハイフン）"
        nameLabel="新しいシーン名"
        button="足す"
        valid={(id) => isNewBeatId(draft, id)}
        onSubmit={(id, title) => {
          setDraft(
            withBeat(draft, id, { title, text: [], sceneCards: [], byCard: {}, byKind: {} }),
          );
          setAt(id);
        }}
      />
      {copied ? (
        <p className="status">
          「{original.title}」のコピー。PR で {scenarioFile(draft.id)} を足します
        </p>
      ) : (
        <IdTitleForm
          summary="コピーして新しいシナリオにする"
          idLabel="新しいシナリオの id（英小文字・数字・ハイフン）"
          nameLabel="新しいシナリオ名"
          button="コピーする"
          valid={(id) => isNewScenarioId(ids, id)}
          onSubmit={(id, title) => {
            setDraft(copyScenario(draft, id, title));
          }}
        />
      )}
      <ScenarioHead scenario={draft} onChange={setDraft} />
      <DraftBar book={book} original={original} draft={draft} />
    </section>
  );
}
