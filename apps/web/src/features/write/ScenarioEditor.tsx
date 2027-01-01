import { useState } from 'react';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import {
  changesOf,
  copyScenario,
  hasChanges,
  isNewScenarioId,
  outcomesLeadingTo,
  withoutBeat,
} from '@cartagraph/core/scenario/changes.ts';
import { scenarioFile } from '@cartagraph/core/scenario/edit.ts';
import type { World } from '@cartagraph/core/world/world.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import type { ScenarioDraft } from '@cartagraph/schema/game/scenario-draft.ts';
import { isNewBeatId, withBeat } from '@cartagraph/core/scenario/write.ts';
import { Help } from '../../components/guide/Help.tsx';
import { StoryGuide } from '../../components/guide/StoryGuide.tsx';
import { Tabs } from '../../components/tabs/Tabs.tsx';
import { SceneBoard } from './board/SceneBoard.tsx';
import { SceneModal } from './board/SceneModal.tsx';
import { BeatPart } from './BeatPart.tsx';
import { DraftBar } from './draft/DraftBar.tsx';
import { IdTitleForm } from './IdTitleForm.tsx';
import { GmNotes } from './about/GmNotes.tsx';
import { ScenarioAbout } from './about/ScenarioAbout.tsx';
import { EDITOR_TABS, loadEditorTab, saveEditorTab } from './editor-tab.ts';
import {
  addSent,
  conflictNotesOf,
  loadScenarioDraft,
  saveScenarioDraft,
} from './draft/scenario-draft.ts';

function confirmRemove(s: Scenario, id: string): boolean {
  const from = outcomesLeadingTo(s, id);
  const note =
    from.length > 0
      ? `\nこのシーンへ行く結果があります。消したあと、行き先を直してください。\n${from.map((f) => `・${f}`).join('\n')}`
      : '';
  return window.confirm(`シーン「${s.beats[id]?.title ?? id}」を消しますか？${note}`);
}

/** 直したものは、PR にするまで、この端末のブラウザに残す */
export function ScenarioEditor({
  book,
  world,
  start,
  ids,
  onBack,
  onDiscard,
}: {
  book: CharacterBook;
  world: World;
  start: ScenarioDraft;
  /** コピーするとき、重ならない id にする */
  ids: string[];
  onBack: () => void;
  onDiscard: () => void;
}) {
  const [original] = useState(start.before);
  const [draft, setState] = useState(start.after);
  const setDraft = (after: Scenario) => {
    setState(after);
    saveScenarioDraft(original, after);
  };
  const [tab, setTab] = useState(loadEditorTab);
  /** 窓で直しているシーン */
  const [at, setAt] = useState<string>();
  const copied = draft.id !== original.id;
  const changes = changesOf(original, draft);
  return (
    <section className="write">
      <button type="button" className="secondary" onClick={onBack}>
        シナリオ選びへ
      </button>
      {/* 書き直す途中で空になっても、下の欄が動かないように、元の名前を出す */}
      <h1>{draft.title.trim() || original.title}</h1>
      <Tabs
        tabs={EDITOR_TABS}
        at={tab}
        onPick={(next) => {
          setTab(next);
          saveEditorTab(next);
        }}
      />
      {tab === 'about' ? (
        <ScenarioAbout scenario={draft} onChange={setDraft}>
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
        </ScenarioAbout>
      ) : null}
      {tab === 'gm' ? <GmNotes scenario={draft} onChange={setDraft} /> : null}
      {tab === 'flow' ? (
        <>
          <Help about="話の組み立て">
            <StoryGuide />
          </Help>
          <SceneBoard scenario={draft} world={world} changed={changes.beats} onPick={setAt} />
          {at === undefined ? null : (
            <SceneModal
              scenario={draft}
              beatId={at}
              onRemove={() => {
                if (!confirmRemove(draft, at)) return;
                setDraft(withoutBeat(draft, at));
                setAt(undefined);
              }}
              onClose={() => {
                setAt(undefined);
              }}
            >
              <BeatPart book={book} world={world} draft={draft} beatId={at} onChange={setDraft} />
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
        </>
      ) : null}
      <DraftBar
        book={book}
        original={original}
        draft={draft}
        notes={conflictNotesOf({ ...start, after: draft })}
        sent={() => loadScenarioDraft(original.id)?.sent ?? []}
        onSent={(scenario) => {
          addSent(original.id, scenario);
        }}
      />
      {!hasChanges(changes) ? null : (
        <button
          type="button"
          className="secondary"
          onClick={() => {
            if (
              window.confirm(
                `「${copied ? draft.title : original.title}」の編集内容を、すべて破棄しますか？`,
              )
            )
              onDiscard();
          }}
        >
          編集内容を破棄
        </button>
      )}
    </section>
  );
}
