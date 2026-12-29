import type { ComponentType } from 'react';
import type { Card, CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { PlaceCard } from '../../components/party/PlaceCard.tsx';
import { TO_HAND } from '../../components/party/places.ts';
import { membersOf } from '@cartagraph/core/game/members.ts';
import { EditBar } from './edit/EditBar.tsx';
import type { TextEdits } from './edit/useTextEdits.ts';
import { PlayDock } from './PlayDock.tsx';
import { PlayLicense } from './head/PlayLicense.tsx';
import type { PartySheet } from './head/usePartySheet.ts';
import { RoadScene } from './view/RoadScene.tsx';
import { LogScene } from './view/LogScene.tsx';
import type { usePlayView } from './view/usePlayView.ts';
import { ViewTabs } from './view/ViewTabs.tsx';
import { PlayStage } from './scene/PlayStage.tsx';
import type { usePlay } from './usePlay.ts';

/** GM モードのときだけ、app から渡る */
export type SceneEditor = ComponentType<{
  original: Scenario;
  draft: Scenario;
  beatId: string;
  onChange: (draft: Scenario) => void;
}>;

export function PlayBody({
  p,
  view,
  ed,
  book,
  scenario,
  editingScene,
  draft,
  onDraft,
  sheet,
  listening,
  fill,
  writing,
  onWriting,
  onBack,
  onAdopt,
  newcomers,
  note,
  debug,
  Editor,
}: {
  p: ReturnType<typeof usePlay>;
  view: ReturnType<typeof usePlayView>;
  ed: TextEdits;
  book: CharacterBook;
  scenario: Scenario;
  editingScene: boolean;
  draft: Scenario;
  onDraft: (draft: Scenario) => void;
  sheet: PartySheet;
  listening: boolean;
  fill: (t: string) => string;
  writing: boolean;
  onWriting: (writing: boolean) => void;
  onBack: () => void;
  onAdopt: (by: number, cards: Card[]) => void;
  newcomers: string[] | undefined;
  note: string | undefined;
  debug: boolean | undefined;
  Editor: SceneEditor | undefined;
}) {
  const { play } = p;
  if (editingScene && Editor) {
    return <Editor original={scenario} draft={draft} beatId={play.beatId} onChange={onDraft} />;
  }
  if (sheet.at !== undefined) {
    return (
      <>
        <PlayLicense
          book={book}
          character={play.character}
          play={play}
          at={sheet.at}
          onWho={sheet.look}
          onEquip={(id, on) => {
            p.equip(id, on);
            // 戦闘の中で付け替えたら、手番が進むので、冒険者証を閉じて知らせを読む
            if (play.battle) sheet.close();
          }}
        />
        <div className="hand-dock">
          <div className="tall places is-low">
            <PlaceCard art={TO_HAND} onPut={sheet.back} />
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <EditBar
        scenario={scenario}
        editing={ed.editing}
        edits={ed.list}
        onToggle={ed.toggle}
        onSent={ed.sent}
      />
      <ViewTabs {...view} />
      {view.view === 'road' ? <RoadScene trail={p.trail} debug={debug} /> : null}
      {view.view === 'log' ? <LogScene play={play} book={book} fill={fill} ed={ed} /> : null}
      {view.view === 'story' ? <PlayStage p={p} ed={ed} listening={listening} fill={fill} /> : null}
      {listening ? null : (
        <PlayDock
          p={p}
          writing={writing}
          hideEnd={view.view === 'log'}
          who={{ book, party: membersOf(play).map((m) => m.character), sheet }}
          onWriting={onWriting}
          onBack={onBack}
          onAdopt={onAdopt}
          newcomers={newcomers}
          note={note}
          debug={debug}
        />
      )}
    </>
  );
}
