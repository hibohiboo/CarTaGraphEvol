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
import { usePlayView } from './view/usePlayView.ts';
import { ViewTabs } from './view/ViewTabs.tsx';
import { PlayStage } from './scene/PlayStage.tsx';
import type { usePlay } from './usePlay.ts';

/** 遊びながら、いまのシーンを直す画面（#168）。GM モードのときだけ、app から渡る */
export type SceneEditor = ComponentType<{
  original: Scenario;
  draft: Scenario;
  at: string;
  onChange: (draft: Scenario) => void;
}>;

/**
 * 帯の下に見せるもの。シーンを直しているあいだはシーンのフォーム（#168）、冒険者証を開いているあいだは冒険者証（#74）、
 * それ以外は、物語か旅路ボード（#213）と、手札を見せる。
 */
export function PlayBody({
  p,
  ed,
  book,
  scenario,
  scene,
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
  ed: TextEdits;
  book: CharacterBook;
  scenario: Scenario;
  /** シーンを直しているか（#168） */
  scene: boolean;
  draft: Scenario;
  onDraft: (draft: Scenario) => void;
  sheet: PartySheet;
  listening: boolean;
  fill: (t: string) => string;
  writing: boolean;
  onWriting: (writing: boolean) => void;
  onBack: () => void;
  onAdopt: (by: number, cards: Card[]) => void;
  /** 新しく酒場に登録された仲間の名前 */
  newcomers: string[] | undefined;
  note: string | undefined;
  debug: boolean | undefined;
  Editor: SceneEditor | undefined;
}) {
  const { play } = p;
  // 結末では、終わり方の下に旅路ボードが出る
  const view = usePlayView({
    busy: listening || writing,
    storyOnly: ed.editing || Boolean(p.beat.end),
  });
  if (scene && Editor) {
    return <Editor original={scenario} draft={draft} at={play.beatId} onChange={onDraft} />;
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
      {view.view === 'road' ? (
        <RoadScene trail={p.trail} debug={debug} />
      ) : (
        <PlayStage p={p} ed={ed} listening={listening} fill={fill} />
      )}
      {listening ? null : (
        <PlayDock
          p={p}
          writing={writing}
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
